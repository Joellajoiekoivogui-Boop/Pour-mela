import { normaliser } from "./texte.ts";
import type { Produit } from "./types.ts";

export const TRIS = {
  nouveautes: "Nouveautés",
  nom: "Nom, de A à Z",
  "prix-asc": "Prix croissant",
  "prix-desc": "Prix décroissant",
} as const;
export type Tri = keyof typeof TRIS;

export type Filtres = { recherche: string; categorie: string; tri: Tri };

export function lireFiltres(params: { get(cle: string): string | null }): Filtres {
  const tri = params.get("tri") ?? "";
  return {
    recherche: params.get("q") ?? "",
    categorie: params.get("categorie") ?? "",
    tri: Object.hasOwn(TRIS, tri) ? (tri as Tri) : "nouveautes",
  };
}

type ProduitListe = Pick<
  Produit,
  "nom" | "accroche" | "description" | "aromes" | "ingredients" | "origine" | "prix" | "cree_le"
> & { categorie: { nom: string; slug: string } };

const comparerNoms = (a: ProduitListe, b: ProduitListe) => a.nom.localeCompare(b.nom, "fr", { numeric: true });

/** Les produits sans prix restent en fin de liste dans les deux sens de tri. */
function comparerPrix(sens: 1 | -1) {
  return (a: ProduitListe, b: ProduitListe) => {
    if (a.prix === null || b.prix === null) return Number(a.prix === null) - Number(b.prix === null) || comparerNoms(a, b);
    return sens * (a.prix - b.prix) || comparerNoms(a, b);
  };
}

const COMPARATEURS: Record<Tri, (a: ProduitListe, b: ProduitListe) => number> = {
  nouveautes: (a, b) => b.cree_le.localeCompare(a.cree_le) || comparerNoms(a, b),
  nom: comparerNoms,
  "prix-asc": comparerPrix(1),
  "prix-desc": comparerPrix(-1),
};

/** Recherche (tous les mots, sans accents), filtre par catégorie et tri. */
export function filtrerProduits<P extends ProduitListe>(produits: P[], { recherche, categorie, tri }: Filtres): P[] {
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  return produits
    .filter((p) => {
      if (categorie && p.categorie.slug !== categorie) return false;
      if (!mots.length) return true;
      const texte = normaliser(
        [p.nom, p.categorie.nom, p.accroche, p.description, p.aromes, p.ingredients, p.origine].join(" "),
      );
      return mots.every((mot) => texte.includes(mot));
    })
    .sort(COMPARATEURS[tri]);
}
