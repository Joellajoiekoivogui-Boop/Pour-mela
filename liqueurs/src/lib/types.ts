export type Categorie = {
  id: string;
  nom: string;
  slug: string;
  description: string;
  ordre: number;
};

export type Produit = {
  id: string;
  categorie_id: string;
  nom: string;
  slug: string;
  accroche: string;
  description: string;
  prix: number | null;
  degre: number | null;
  volume_cl: number | null;
  origine: string;
  ingredients: string;
  aromes: string;
  /** Chemins Supabase Storage, ou « /demo/… » pour les visuels livrés avec le site. */
  photos: string[];
  visible: boolean;
  mis_en_avant: boolean;
  cree_le: string;
};

export type Parametres = {
  nom: string;
  slogan: string;
  devise: string;
  age_minimum: number;
  demonstration: boolean;
  telephone: string;
  whatsapp: string;
  email: string;
  adresse: string;
  horaires: string;
  presentation: string;
  vision: string;
  engagements: string;
  raison_sociale: string;
  immatriculation: string;
  responsable: string;
  hebergeur: string;
  licence: string;
};

export type Message = {
  id: string;
  nom: string;
  email: string;
  telephone: string;
  message: string;
  lu: boolean;
  cree_le: string;
};

/** Résultat d'une action serveur, affiché tel quel dans les formulaires. */
export type Resultat = { ok: boolean; message: string; erreurs?: Record<string, string> } | null;
