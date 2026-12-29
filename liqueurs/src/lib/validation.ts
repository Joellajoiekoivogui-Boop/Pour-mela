import { creerSlug, lienTelephone, lienWhatsApp } from "./texte.ts";

export type Erreurs = Record<string, string>;
export type Lecture<T> = { donnees: T; erreurs: Erreurs };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const estUuid = (v: string) => UUID.test(v);

/** Photo téléversée dans Supabase Storage, ou visuel de démonstration livré avec le site. */
const PHOTO = /^(?:\/demo\/[a-z0-9-]+\.webp|[0-9a-f-]{36}\.(?:webp|jpg|png|avif))$/;
export const MAX_PHOTOS = 6;

function lecteur(form: FormData) {
  const erreurs: Erreurs = {};
  const texte = (cle: string, max: number, min = 0, requis = "Ce champ est obligatoire.") => {
    const v = String(form.get(cle) ?? "").replace(/\r\n/g, "\n").trim();
    if (min && !v) erreurs[cle] = requis;
    else if (v.length < min) erreurs[cle] = `${min} caractères au minimum.`;
    else if (v.length > max) erreurs[cle] = `${max} caractères au maximum.`;
    return v;
  };
  const nombre = (cle: string, min: number, max: number) => {
    // Accepte « 350 000 », « 17,5 » et les espaces insécables.
    const brut = String(form.get(cle) ?? "").replace(/\s/g, "").replace(",", ".");
    if (!brut) return null;
    const n = /^\d+(\.\d+)?$/.test(brut) ? Number(brut) : NaN;
    if (Number.isNaN(n)) erreurs[cle] = "Saisissez un nombre.";
    else if (n < min || n > max) erreurs[cle] = `Valeur attendue entre ${min} et ${max}.`;
    else return n;
    return null;
  };
  return { erreurs, texte, nombre };
}

export function lireProduit(form: FormData) {
  const { erreurs, texte, nombre } = lecteur(form);
  const nom = texte("nom", 100, 2);
  const slug = creerSlug(nom);
  if (nom && !slug) erreurs.nom = "Le nom doit contenir au moins une lettre ou un chiffre.";
  const categorie_id = String(form.get("categorie_id") ?? "");
  if (!estUuid(categorie_id)) erreurs.categorie_id = "Choisissez une catégorie.";
  const photos = [...new Set(form.getAll("photos").map(String))];
  if (photos.length > MAX_PHOTOS) erreurs.photos = `${MAX_PHOTOS} photos au maximum.`;
  else if (!photos.every((p) => PHOTO.test(p))) erreurs.photos = "Une des photos est invalide.";
  return {
    donnees: {
      nom,
      slug,
      categorie_id,
      accroche: texte("accroche", 160),
      description: texte("description", 3000, 10),
      prix: nombre("prix", 0, 9_999_999_999),
      degre: nombre("degre", 0, 100),
      volume_cl: nombre("volume_cl", 0.1, 99_999),
      origine: texte("origine", 100),
      ingredients: texte("ingredients", 500),
      aromes: texte("aromes", 500),
      photos,
      visible: form.get("visible") === "on",
      mis_en_avant: form.get("mis_en_avant") === "on",
    },
    erreurs,
  };
}

export function lireCategorie(form: FormData) {
  const { erreurs, texte, nombre } = lecteur(form);
  const nom = texte("nom", 60, 2);
  const slug = creerSlug(nom);
  if (nom && !slug) erreurs.nom = "Le nom doit contenir au moins une lettre ou un chiffre.";
  const ordre = nombre("ordre", 0, 999) ?? 0;
  if (!Number.isInteger(ordre)) erreurs.ordre = "Saisissez un nombre entier.";
  return { donnees: { nom, slug, description: texte("description", 300), ordre }, erreurs };
}

export function lireParametres(form: FormData) {
  const { erreurs, texte, nombre } = lecteur(form);
  const devise = texte("devise", 3, 3).toUpperCase();
  if (!erreurs.devise && !Intl.supportedValuesOf("currency").includes(devise)) erreurs.devise = "Code de devise inconnu (ex. GNF, XOF, EUR).";
  const age = nombre("age_minimum", 18, 25);
  if (age === null && !erreurs.age_minimum) erreurs.age_minimum = "Ce champ est obligatoire.";
  if (age !== null && !Number.isInteger(age)) erreurs.age_minimum = "Saisissez un nombre entier.";
  const email = texte("email", 200);
  if (email && !EMAIL.test(email)) erreurs.email = "Adresse e-mail invalide.";
  const telephone = texte("telephone", 40);
  if (telephone && !lienTelephone(telephone)) erreurs.telephone = "Numéro invalide.";
  const whatsapp = texte("whatsapp", 40);
  if (whatsapp && !lienWhatsApp(whatsapp)) erreurs.whatsapp = "Numéro complet avec l'indicatif du pays, par exemple +224 suivi du numéro.";
  return {
    donnees: {
      nom: texte("nom", 60, 2),
      slogan: texte("slogan", 200),
      devise,
      age_minimum: age ?? 18,
      demonstration: form.get("demonstration") === "on",
      telephone,
      whatsapp,
      email,
      adresse: texte("adresse", 300),
      horaires: texte("horaires", 300),
      presentation: texte("presentation", 3000),
      vision: texte("vision", 3000),
      engagements: texte("engagements", 3000),
      raison_sociale: texte("raison_sociale", 300),
      immatriculation: texte("immatriculation", 300),
      responsable: texte("responsable", 200),
      hebergeur: texte("hebergeur", 500),
      licence: texte("licence", 300),
    },
    erreurs,
  };
}

export function lireMessage(form: FormData) {
  const { erreurs, texte } = lecteur(form);
  const nom = texte("nom", 100, 2, "Indiquez votre nom.");
  const email = texte("email", 200);
  const telephone = texte("telephone", 40);
  if (email && !EMAIL.test(email)) erreurs.email = "Adresse e-mail invalide.";
  if (telephone && !lienTelephone(telephone)) erreurs.telephone = "Numéro de téléphone invalide.";
  if (!email && !telephone) erreurs.email = "Indiquez une adresse e-mail ou un téléphone pour recevoir une réponse.";
  return { donnees: { nom, email, telephone, message: texte("message", 3000, 10, "Écrivez votre message.") }, erreurs };
}
