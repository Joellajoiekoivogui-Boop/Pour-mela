import assert from "node:assert/strict";
import { test } from "node:test";
import { calculerAge } from "../age.ts";
import { filtrerProduits, lireFiltres } from "../catalogue.ts";
import { creerSlug, formaterPrix, lienWhatsApp } from "../texte.ts";
import { lireMessage, lireParametres, lireProduit } from "../validation.ts";

const form = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x);
  return f;
};

test("slug : accents, ligatures et ponctuation", () => {
  assert.equal(creerSlug("  Crème d'Œillet & Café n° 5 "), "creme-d-oeillet-cafe-n-5");
  assert.equal(creerSlug("!!!"), "");
});

test("prix : format français avec code devise", () => {
  assert.equal(formaterPrix(350000, "GNF").replace(/\s/g, " "), "350 000 GNF");
  assert.equal(formaterPrix(29.9, "EUR").replace(/\s/g, " "), "29,90 EUR");
  assert.equal(formaterPrix(null, "GNF"), "Prix sur demande");
});

test("WhatsApp : exige un numéro international", () => {
  assert.equal(lienWhatsApp("+224 600 00 00 00"), "https://wa.me/224600000000");
  assert.equal(lienWhatsApp("00224600000000", "Bonjour à tous"), "https://wa.me/224600000000?text=Bonjour%20%C3%A0%20tous");
  assert.equal(lienWhatsApp("0600000000"), null);
  assert.equal(lienWhatsApp(""), null);
});

test("âge : anniversaire du jour, veille, dates impossibles", () => {
  const j = new Date(2026, 5, 15);
  assert.equal(calculerAge(15, 6, 2008, j), 18);
  assert.equal(calculerAge(16, 6, 2008, j), 17);
  assert.equal(calculerAge(29, 2, 2008, j), 18);
  assert.equal(calculerAge(31, 2, 2000, j), null);
  assert.equal(calculerAge(29, 2, 2007, j), null);
  assert.equal(calculerAge(1, 1, 2030, j), null);
  assert.equal(calculerAge(NaN, 1, 2000, j), null);
});

const p = (nom: string, cat: string, prix: number | null, cree_le: string) => ({
  nom, prix, cree_le, accroche: "", description: "", aromes: "", ingredients: "", origine: "",
  categorie: { nom: cat, slug: creerSlug(cat) },
});
const liste = [
  p("Café torréfié", "Café", 300, "2026-01-01"),
  p("Anis étoilé", "Plantes", null, "2026-01-03"),
  p("Écorce", "Plantes", 100, "2026-01-02"),
];
const noms = (q: Record<string, string>) =>
  filtrerProduits(liste, lireFiltres({ get: (k) => q[k] ?? null })).map((x) => x.nom);

test("catalogue : recherche, filtre et tris", () => {
  assert.deepEqual(noms({}), ["Anis étoilé", "Écorce", "Café torréfié"]);
  assert.deepEqual(noms({ q: "CAFE torrefie" }), ["Café torréfié"]);
  assert.deepEqual(noms({ q: "ecorce café" }), []);
  assert.deepEqual(noms({ q: "l'ecorce" }), noms({ q: "l’écorce" }));
  assert.deepEqual(noms({ categorie: "plantes", tri: "nom" }), ["Anis étoilé", "Écorce"]);
  assert.deepEqual(noms({ tri: "prix-asc" }), ["Écorce", "Café torréfié", "Anis étoilé"]);
  assert.deepEqual(noms({ tri: "prix-desc" }), ["Café torréfié", "Écorce", "Anis étoilé"]);
  assert.deepEqual(noms({ tri: "toString" }), noms({}));
});

const id = "3f0c1f8e-0000-4000-8000-000000000001";
test("produit : nombres à la française et photos contrôlées", () => {
  const ok = lireProduit(form({ nom: "Test", categorie_id: id, description: "Une description.", prix: "350 000", degre: "17,5", visible: "on", photos: ["/demo/hibiscus.webp", `${id}.webp`] }));
  assert.deepEqual(ok.erreurs, {});
  assert.equal(ok.donnees.prix, 350000);
  assert.equal(ok.donnees.degre, 17.5);
  assert.equal(ok.donnees.visible, true);
  assert.equal(ok.donnees.mis_en_avant, false);
  const ko = lireProduit(form({ nom: "", categorie_id: "x", description: "court", prix: "-5", degre: "140", photos: "https://ailleurs.example/x.png" }));
  assert.deepEqual(Object.keys(ko.erreurs).sort(), ["categorie_id", "degre", "description", "nom", "photos", "prix"]);
});

test("message : un moyen de réponse est exigé", () => {
  assert.ok(lireMessage(form({ nom: "Awa", message: "Bonjour, une question." })).erreurs.email);
  assert.deepEqual(lireMessage(form({ nom: "Awa", telephone: "+224 600 00 00 00", message: "Bonjour, une question." })).erreurs, {});
});

test("paramètres : devise et âge", () => {
  const base = { nom: "Maison", devise: "gnf", age_minimum: "18" };
  assert.deepEqual(lireParametres(form(base)).erreurs, {});
  assert.ok(lireParametres(form({ ...base, devise: "ZZZ" })).erreurs.devise);
  assert.ok(lireParametres(form({ ...base, age_minimum: "16" })).erreurs.age_minimum);
  assert.ok(lireParametres(form({ ...base, age_minimum: "" })).erreurs.age_minimum);
});
