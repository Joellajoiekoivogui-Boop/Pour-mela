// Test de bout en bout, contre un Supabase LOCAL uniquement (il crée et supprime des données).
//   E2E_ADMIN, E2E_AUTRE : comptes « email:motdepasse », le premier administrateur, le second non.
//   SITE : adresse du site lancé avec « npm run build && npm start ».
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { createClient } = require("@supabase/supabase-js");

process.loadEnvFile(".env.local");
const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CLE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(URL_SB)) throw new Error("Refusé : ce test ne vise qu'un Supabase local.");
const SITE = process.env.SITE ?? "http://localhost:3100";
const compte = (v) => { const [email, password] = v.split(":"); return { email, password }; };
const admin = compte(process.env.E2E_ADMIN);
const autre = compte(process.env.E2E_AUTRE);
const NOM = `Essai Œillet ${Date.now()}`;
const SLUG = NOM.toLowerCase().replace("œ", "oe").replaceAll(" ", "-");

let echecs = 0;
async function etape(nom, f) {
  try { await f(); console.log("ok    ", nom); }
  catch (e) { echecs++; console.log("ÉCHEC ", nom, "\n      ", e.message.split("\n").slice(0, 6).join("\n       ")); }
}
const client = () => createClient(URL_SB, CLE, { auth: { persistSession: false } });

async function securite() {
  const anonyme = client();
  const connecte = client();
  assert.equal((await connecte.auth.signInWithPassword(autre)).error, null);
  const patron = client();
  assert.equal((await patron.auth.signInWithPassword(admin)).error, null);
  const { data: [cat] } = await patron.from("categories").select("id").limit(1);
  const cache = { nom: "Produit masqué", slug: `masque-${Date.now()}`, categorie_id: cat.id, visible: false };
  const { data: [masque] } = await patron.from("produits").insert(cache).select();

  for (const [qui, c] of [["anonyme", anonyme], ["compte sans droits", connecte]]) {
    await etape(`RLS, ${qui} : aucune écriture ni lecture réservée`, async () => {
      assert.equal((await c.from("produits").select("id").eq("id", masque.id)).data.length, 0, "produit masqué lisible");
      assert.ok((await c.from("produits").insert({ ...cache, slug: "pirate" })).error, "ajout de produit accepté");
      await c.from("produits").update({ prix: 1 }).neq("prix", 1);
      await c.from("produits").delete().neq("slug", "");
      await c.from("categories").update({ nom: "Pirate" }).neq("slug", "");
      await c.from("parametres").update({ nom: "Pirate" }).eq("id", true);
      assert.ok(!(await c.from("messages").select("id")).data?.length, "messages lisibles");
      assert.ok((await c.from("messages").insert({ nom: "Pirate", email: "a@b.co", message: "contournement" })).error, "insertion directe d'un message");
      const { data: { user } } = await c.auth.getUser();
      assert.ok((await c.from("administrateurs").insert({ user_id: user?.id ?? masque.id })).error, "auto-promotion acceptée");
      assert.ok((await c.storage.from("produits").upload(`${crypto.randomUUID()}.webp`, new Blob(["x"], { type: "image/webp" }))).error, "téléversement accepté");
      const { data } = await patron.from("produits").select("id").eq("prix", 1);
      assert.equal(data.length, 0, "prix modifié");
      assert.notEqual((await patron.from("parametres").select("nom").single()).data.nom, "Pirate");
      assert.equal((await patron.from("categories").select("id").eq("nom", "Pirate")).data.length, 0);
      assert.equal((await patron.from("produits").select("id").eq("id", masque.id)).data.length, 1, "produit supprimé");
    });
  }
  await etape("messages : 5 par heure et par expéditeur, pas plus", async () => {
    const email = `debit${Date.now()}@exemple.test`;
    const envoi = () => anonyme.rpc("envoyer_message", { p_nom: "Débit", p_email: email, p_telephone: "", p_message: "Message de test du débit." });
    for (let i = 0; i < 5; i++) assert.equal((await envoi()).error, null);
    assert.equal((await envoi()).error?.message, "trop_de_messages");
    await patron.from("messages").delete().eq("email", email);
  });
  await patron.from("produits").delete().eq("id", masque.id);
  return patron;
}

async function porteAge(navigateur) {
  const saisir = async (page, j, m, a) => {
    await page.getByLabel("Jour").fill(j); await page.getByLabel("Mois").fill(m); await page.getByLabel("Année").fill(a);
    await page.getByRole("button", { name: "Entrer" }).click();
  };
  await etape("âge : contenu masqué, date fausse signalée, mineur refusé même après rechargement", async () => {
    const page = await (await navigateur.newContext()).newPage();
    await page.goto(`${SITE}/catalogue`);
    assert.equal(await page.getByRole("heading", { name: "Le catalogue" }).isVisible(), false);
    await saisir(page, "31", "02", "1990");
    await page.getByText("Cette date n’existe pas").waitFor();
    await saisir(page, "01", "01", String(new Date().getFullYear() - 10));
    await page.getByText("Accès réservé aux adultes").waitFor();
    await page.reload();
    await page.getByText("Accès réservé aux adultes").waitFor();
    await page.getByRole("link", { name: "Mentions légales" }).click();
    await page.getByRole("heading", { name: "Mentions légales", level: 1 }).waitFor();
    await page.locator("footer").getByRole("link", { name: "Catalogue" }).click();
    await page.getByText("Accès réservé aux adultes").waitFor();
  });
  await etape("âge : adulte admis, et reconnu à la visite suivante", async () => {
    const contexte = await navigateur.newContext();
    const page = await contexte.newPage();
    await page.goto(`${SITE}/catalogue`);
    await saisir(page, "15", "6", "1990");
    await page.getByRole("heading", { name: "Le catalogue" }).waitFor();
    const suite = await contexte.newPage();
    await suite.goto(`${SITE}/`);
    assert.equal(await suite.getByRole("dialog").isVisible(), false);
    await contexte.close();
  });
}

async function visiteur(page) {
  const cartes = page.locator("main article");
  await etape("catalogue : recherche sans accents, filtre, tri, adresse partageable", async () => {
    await page.goto(`${SITE}/catalogue`);
    const total = await cartes.count();
    assert.ok(total >= 12);
    await page.getByRole("searchbox").fill("cafe torrefie");
    await page.waitForFunction(() => document.querySelectorAll("main article").length === 1);
    assert.match(page.url(), /q=cafe\+torrefie/);
    await page.getByRole("searchbox").fill("zzz");
    await page.getByText("Aucune liqueur ne correspond").waitFor();
    await page.getByRole("button", { name: "Effacer les filtres" }).click();
    await page.waitForFunction((n) => document.querySelectorAll("main article").length === n, total);
    await page.getByRole("button", { name: "Crèmes" }).click();
    await page.waitForFunction(() => document.querySelectorAll("main article").length === 2);
    await page.getByLabel("Trier par").selectOption("prix-asc");
    assert.deepEqual(await cartes.locator("h3").allInnerTexts(), ["Crème de coco", "Crème de vanille"]);
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll("main article").length === 2);
    assert.deepEqual(await cartes.locator("h3").allInnerTexts(), ["Crème de coco", "Crème de vanille"]);
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("select").value === "nouveautes");
  });
  await etape("fiche produit : prix, composition, question préremplie", async () => {
    await page.goto(`${SITE}/catalogue/hibiscus`);
    await page.getByText("Prix indicatif, à confirmer").waitFor();
    await page.getByText("22 % vol.").waitFor();
    await page.getByRole("link", { name: "Poser une question" }).click();
    await page.waitForURL(/contact/);
    assert.match(await page.getByLabel(/^Message/).inputValue(), /Hibiscus/);
  });
  await etape("contact : erreurs signalées sans perte de saisie, puis envoi", async () => {
    await page.getByLabel(/^Nom/).fill(NOM);
    await page.getByRole("button", { name: "Envoyer le message" }).click();
    await page.getByText("Indiquez une adresse e-mail ou un téléphone").waitFor();
    assert.equal(await page.getByLabel(/^Nom/).inputValue(), NOM);
    await page.getByLabel("E-mail").fill(`e2e${Date.now()}@exemple.test`);
    await page.getByRole("button", { name: "Envoyer le message" }).click();
    await page.getByText("Votre message est bien arrivé").waitFor();
  });
}

async function administration(page, public_, patron) {
  const connexion = async (c) => {
    await page.getByLabel(/^E-mail/).fill(c.email);
    await page.getByLabel(/^Mot de passe/).fill(c.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
  };
  const image = async (couleur) => Buffer.from((await page.evaluate((c) => {
    const t = document.createElement("canvas"); t.width = 2400; t.height = 3000;
    const x = t.getContext("2d"); x.fillStyle = c; x.fillRect(0, 0, 2400, 3000);
    return t.toDataURL("image/png").split(",")[1];
  }, couleur)), "base64");
  const statut = async (chemin) => (await public_.goto(SITE + chemin)).status();
  const ligne = page.locator(`[data-produit="${SLUG}"]`);
  const chemins = async () => (await patron.from("produits").select("photos").eq("slug", SLUG).single()).data.photos;
  const existe = async (p) => !(await patron.storage.from("produits").download(p)).error;

  await etape("admin : pages fermées sans connexion, mauvais mot de passe et compte ordinaire refusés", async () => {
    for (const p of ["", "/produits/nouveau", "/categories", "/messages", "/parametres"]) {
      await page.goto(`${SITE}/admin${p}`);
      assert.match(page.url(), /connexion$/);
    }
    await connexion({ ...admin, password: "faux" });
    await page.getByText("E-mail ou mot de passe incorrect").waitFor();
    await connexion(autre);
    await page.getByText("Ce compte n’a pas les droits").waitFor();
    await page.goto(`${SITE}/admin`);
    assert.match(page.url(), /connexion$/);
  });
  await etape("admin : connexion", async () => {
    await connexion(admin);
    await page.getByRole("heading", { name: /^Produits/ }).waitFor();
  });
  await etape("admin : ajout d'un produit avec deux photos réduites", async () => {
    await page.getByRole("link", { name: "Ajouter un produit" }).click();
    await page.getByRole("heading", { name: "Ajouter un produit" }).waitFor();
    await page.getByLabel(/^Nom/).fill(NOM);
    await page.getByRole("button", { name: "Ajouter le produit" }).click();
    await page.getByText("Choisissez une catégorie.").waitFor();
    assert.equal(await page.getByLabel(/^Nom/).inputValue(), NOM, "saisie perdue après erreur");
    await page.getByLabel(/^Catégorie/).selectOption({ label: "Crèmes" });
    await page.getByLabel("Prix indicatif").fill("123 456");
    await page.getByLabel(/^Description/).fill("Produit créé par le test automatique.");
    await page.locator("input[type=file]").setInputFiles([
      { name: "a.png", mimeType: "image/png", buffer: await image("#7a1f1f") },
      { name: "b.png", mimeType: "image/png", buffer: await image("#1f3d7a") },
      { name: "faux.txt", mimeType: "text/plain", buffer: Buffer.from("non") },
    ]);
    await page.getByText("faux.txt : format non accepté").waitFor();
    assert.equal(await page.locator("input[name=photos]").count(), 2);
    await page.getByRole("button", { name: "Ajouter le produit" }).click();
    await page.getByText("Produit ajouté au catalogue.").waitFor();
    const { data } = await patron.storage.from("produits").download((await chemins())[0]);
    assert.equal(data.type, "image/webp");
    assert.ok(data.size < 200_000);
  });
  await etape("public : le produit apparaît aussitôt, photo affichée", async () => {
    assert.equal(await statut(`/catalogue/${SLUG}`), 200);
    await public_.getByText(/123\s456\sGNF/).first().waitFor();
    const photo = public_.getByRole("img", { name: `Bouteille ${NOM}` });
    await photo.waitFor();
    await public_.waitForFunction((n) => { const i = document.querySelector(`img[alt="${n}"]`); return i.complete && i.naturalWidth > 0; }, `Bouteille ${NOM}`);
    await public_.goto(`${SITE}/catalogue`);
    await public_.getByRole("link", { name: NOM }).waitFor();
  });
  await etape("admin : prix et photos modifiés, ancienne photo effacée, adresse inchangée", async () => {
    const [premiere, seconde] = await chemins();
    await ligne.getByRole("link", { name: `Modifier ${NOM}` }).click();
    await page.getByRole("button", { name: "Avancer la photo 2" }).click();
    await page.getByRole("button", { name: "Retirer la photo 2" }).click();
    await page.getByLabel("Prix indicatif").fill("99 000");
    await page.getByLabel(/^Nom/).fill(`${NOM} bis`);
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await page.getByText("Produit modifié.").waitFor();
    assert.deepEqual(await chemins(), [seconde]);
    assert.equal(await existe(premiere), false);
    assert.equal(await existe(seconde), true);
    assert.equal(await statut(`/catalogue/${SLUG}`), 200);
    await public_.getByText(/99\s000\sGNF/).first().waitFor();
    await public_.getByRole("heading", { name: `${NOM} bis` }).waitFor();
  });
  await etape("admin : doublon de nom refusé", async () => {
    await page.goto(`${SITE}/admin/produits/nouveau`);
    await page.getByLabel(/^Nom/).fill("Hibiscus");
    await page.getByLabel(/^Catégorie/).selectOption({ index: 1 });
    await page.getByLabel(/^Description/).fill("Une description suffisante.");
    await page.getByRole("button", { name: "Ajouter le produit" }).click();
    await page.getByText("Un produit porte déjà ce nom.").waitFor();
  });
  await etape("admin : masquer puis réafficher", async () => {
    await page.goto(`${SITE}/admin`);
    await ligne.getByRole("switch").click();
    await ligne.getByText("Masqué").waitFor();
    assert.equal(await statut(`/catalogue/${SLUG}`), 404);
    await ligne.getByRole("switch").click();
    await ligne.getByText("Visible", { exact: true }).waitFor();
    assert.equal(await statut(`/catalogue/${SLUG}`), 200);
  });
  await etape("admin : suppression confirmée, photo effacée", async () => {
    const [photo] = await chemins();
    await ligne.getByRole("button", { name: /^Supprimer/ }).click();
    await ligne.getByRole("button", { name: "Annuler" }).click();
    await ligne.getByRole("button", { name: /^Supprimer «/ }).click();
    await ligne.getByRole("dialog").getByRole("button", { name: "Supprimer", exact: true }).click();
    await page.getByText("Produit supprimé.").waitFor();
    assert.equal(await ligne.count(), 0);
    assert.equal(await existe(photo), false);
    assert.equal(await statut(`/catalogue/${SLUG}`), 404);
  });
  await etape("admin : catégories (ajout, modification, suppression, refus si non vide)", async () => {
    await page.goto(`${SITE}/admin/categories`);
    const ajout = page.locator("section");
    await ajout.getByLabel(/^Nom/).fill(NOM);
    await ajout.getByRole("button", { name: "Ajouter la catégorie" }).click();
    const cat = page.locator(`[data-categorie="${SLUG}"]`);
    await cat.waitFor();
    await cat.locator("summary").click();
    await cat.getByLabel("Description").fill("Description modifiée");
    await cat.getByRole("button", { name: "Enregistrer" }).click();
    await cat.getByText("Catégorie modifiée.").waitFor();
    assert.equal((await patron.from("categories").select("description").eq("slug", SLUG).single()).data.description, "Description modifiée");
    const supprimer = async (c) => {
      await c.getByRole("button", { name: /^Supprimer/ }).click();
      await c.getByRole("dialog").getByRole("button", { name: "Supprimer", exact: true }).click();
    };
    await supprimer(cat);
    await page.getByText("Catégorie supprimée.").waitFor();
    await supprimer(page.locator('[data-categorie="cremes"]'));
    await page.getByText("contient encore des produits. Déplacez-les").waitFor();
  });
  await etape("admin : message reçu, marqué lu, supprimé", async () => {
    await page.goto(`${SITE}/admin/messages`);
    const m = page.locator("main li").filter({ hasText: NOM });
    await m.getByText("Nouveau").waitFor();
    await m.getByRole("button", { name: "Marquer lu", exact: true }).click();
    await m.getByRole("button", { name: "Marquer non lu" }).waitFor();
    await m.getByRole("button", { name: /^Supprimer/ }).click();
    await m.getByRole("dialog").getByRole("button", { name: "Supprimer", exact: true }).click();
    await page.getByText("Message supprimé.").waitFor();
    assert.equal(await m.count(), 0);
  });
  await etape("admin : paramètres publiés sur le site, WhatsApp et bandeau compris", async () => {
    const { data: avant } = await patron.from("parametres").select("*").single();
    try {
      await page.goto(`${SITE}/admin/parametres`);
      await page.getByLabel("WhatsApp").fill("0600");
      await page.getByRole("button", { name: "Enregistrer les paramètres" }).click();
      await page.getByText("Numéro complet avec l'indicatif").waitFor();
      await page.getByLabel("WhatsApp").fill("+224 600 00 00 00");
      await page.getByLabel("Âge minimum").fill("21");
      await page.getByLabel(/Afficher le bandeau/).uncheck();
      await page.getByRole("button", { name: "Enregistrer les paramètres" }).click();
      await page.getByText("Le site est à jour.").waitFor();
      await public_.goto(`${SITE}/catalogue/hibiscus`);
      // L'âge requis a augmenté : la vérification est redemandée.
      await public_.getByRole("dialog").waitFor();
      assert.match(await public_.locator('a[href^="https://wa.me/224600000000?text="]').getAttribute("href"), /Hibiscus/);
      assert.equal(await public_.getByText("Catalogue de démonstration").count(), 0);
    } finally {
      await page.goto(`${SITE}/admin/parametres`);
      await page.getByLabel("WhatsApp").fill(avant.whatsapp);
      await page.getByLabel("Âge minimum").fill(String(avant.age_minimum));
      await page.getByLabel(/Afficher le bandeau/).setChecked(avant.demonstration);
      await page.getByRole("button", { name: "Enregistrer les paramètres" }).click();
      await page.getByText("Le site est à jour.").waitFor();
    }
  });
  await etape("admin : déconnexion", async () => {
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.waitForURL(/connexion$/);
    await page.goto(`${SITE}/admin`);
    assert.match(page.url(), /connexion$/);
  });
}

(async () => {
  const navigateur = await chromium.launch();
  const erreurs = [];
  const ouvrir = async () => {
    const contexte = await navigateur.newContext({ viewport: { width: 1280, height: 900 } });
    await contexte.addCookies([{ name: "age_verifie", value: "18", url: SITE }]);
    contexte.setDefaultTimeout(10_000);
    const page = await contexte.newPage();
    page.on("pageerror", (e) => erreurs.push(e.message));
    return page;
  };
  try {
    const patron = await securite();
    await porteAge(navigateur);
    await visiteur(await ouvrir());
    await administration(await ouvrir(), await ouvrir(), patron);
    await etape("aucune erreur JavaScript", () => assert.deepEqual(erreurs, []));
  } finally {
    await navigateur.close();
  }
  console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est vert");
  process.exit(echecs ? 1 : 0);
})();
