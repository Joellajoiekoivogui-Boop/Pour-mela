"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { filtrerProduits, lireFiltres, TRIS, type Tri } from "@/lib/catalogue";
import type { ProduitCatalogue } from "@/lib/donnees";
import type { Categorie } from "@/lib/types";
import { CarteProduit } from "./CarteProduit";

export function GrilleProduits({ produits, devise }: { produits: ProduitCatalogue[]; devise: string }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
      {produits.map((p, i) => (
        <li key={p.id}><CarteProduit produit={p} devise={devise} prioritaire={i < 2} /></li>
      ))}
    </ul>
  );
}

export function Catalogue({ produits, categories, devise }: { produits: ProduitCatalogue[]; categories: Categorie[]; devise: string }) {
  const params = useSearchParams();
  const filtres = lireFiltres(params);
  const [saisie, setSaisie] = useState(filtres.recherche);
  // L'adresse a changé sans passer par le champ (retour arrière, lien) : on suit l'adresse.
  const [vue, setVue] = useState(filtres.recherche);
  if (vue !== filtres.recherche) {
    setVue(filtres.recherche);
    if (filtres.recherche !== saisie.trim()) setSaisie(filtres.recherche);
  }

  const recherche = useDeferredValue(saisie);
  const { categorie, tri } = filtres;
  const resultats = useMemo(
    () => filtrerProduits(produits, { recherche, categorie, tri }),
    [produits, recherche, categorie, tri],
  );

  /** Les filtres vivent dans l'adresse : une recherche se partage et survit au retour arrière. */
  function modifier(cle: string, valeur: string, remplacer = false) {
    const suite = new URLSearchParams(window.location.search);
    if (valeur) suite.set(cle, valeur);
    else suite.delete(cle);
    const url = suite.size ? `?${suite}` : window.location.pathname;
    window.history[remplacer ? "replaceState" : "pushState"](null, "", url);
  }

  function effacer() {
    setSaisie("");
    window.history.pushState(null, "", window.location.pathname);
  }

  return (
    <>
      <search className="mt-10 grid gap-5 border-y border-ivoire/15 py-5 lg:grid-cols-[minmax(14rem,20rem)_1fr_auto] lg:items-center lg:gap-8">
        <label className="relative block">
          <span className="sr-only">Rechercher une liqueur</span>
          <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-cendre" />
          <input
            type="search" value={saisie} placeholder="Nom, arôme, ingrédient" enterKeyHint="search"
            onChange={(e) => { setSaisie(e.target.value); modifier("q", e.target.value.trim(), true); }}
            className="champ pl-11"
          />
        </label>
        <div role="group" aria-label="Filtrer par famille" className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          {[{ slug: "", nom: "Tout" }, ...categories].map((c) => (
            <button
              key={c.slug} type="button" aria-pressed={categorie === c.slug} onClick={() => modifier("categorie", c.slug)}
              className="min-h-11 shrink-0 border border-ivoire/25 px-4 text-sm transition-colors hover:border-or aria-pressed:border-or aria-pressed:bg-or aria-pressed:text-noir"
            >
              {c.nom}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3">
          <span className="shrink-0 text-sm text-cendre">Trier par</span>
          <select value={tri} onChange={(e) => modifier("tri", e.target.value === "nouveautes" ? "" : (e.target.value as Tri))} className="champ bg-noir lg:w-auto">
            {Object.entries(TRIS).map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}
          </select>
        </label>
      </search>

      <p role="status" className="my-6 text-sm text-cendre">
        {resultats.length === 0 ? "Aucun résultat" : `${resultats.length} ${resultats.length > 1 ? "liqueurs" : "liqueur"}`}
      </p>

      {resultats.length > 0 ? (
        <GrilleProduits produits={resultats} devise={devise} />
      ) : produits.length > 0 ? (
        <div className="py-16 text-center">
          <p className="font-titre text-3xl">Aucune liqueur ne correspond</p>
          <p className="mt-3 text-cendre">Essayez un autre mot ou une autre famille.</p>
          <button type="button" onClick={effacer} className="bouton bouton-contour mt-6">Effacer les filtres</button>
        </div>
      ) : (
        <p className="py-16 text-center font-titre text-3xl">Le catalogue ouvre bientôt.</p>
      )}
    </>
  );
}
