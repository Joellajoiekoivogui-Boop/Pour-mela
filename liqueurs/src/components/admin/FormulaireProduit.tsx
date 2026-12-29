"use client";

import { useState } from "react";
import Link from "next/link";
import { enregistrerProduit } from "@/app/admin/actions";
import { Case, Champ, Choix, Retour, ZoneTexte } from "@/components/Champ";
import type { Categorie, Produit } from "@/lib/types";
import { useFormulaire } from "@/lib/useFormulaire";
import { ChampPhotos } from "./ChampPhotos";

const nombre = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function FormulaireProduit({ categories, produit: p }: { categories: Categorie[]; produit?: Produit }) {
  const { etat, enCours, onSubmit } = useFormulaire(enregistrerProduit.bind(null, p?.id ?? null));
  const [envoiPhotos, setEnvoiPhotos] = useState(false);
  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid max-w-3xl gap-7">
      <ChampPhotos initiales={p?.photos ?? []} erreur={etat?.erreurs?.photos} onEnvoi={setEnvoiPhotos} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Champ nom="nom" label="Nom" required maxLength={100} defaultValue={p?.nom} etat={etat} />
        <Choix nom="categorie_id" label="Catégorie" required defaultValue={p?.categorie_id ?? ""} etat={etat}>
          <option value="" disabled>Choisir</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </Choix>
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        <Champ nom="prix" label="Prix indicatif" inputMode="decimal" defaultValue={nombre(p?.prix)} etat={etat} aide="Vide : « Prix sur demande »." />
        <Champ nom="degre" label="Degré (% vol.)" inputMode="decimal" defaultValue={nombre(p?.degre)} etat={etat} />
        <Champ nom="volume_cl" label="Contenance (cl)" inputMode="decimal" defaultValue={nombre(p?.volume_cl)} etat={etat} />
      </div>
      <Champ nom="accroche" label="Accroche" maxLength={160} defaultValue={p?.accroche} etat={etat} aide="Une phrase courte, affichée sur la carte du produit." />
      <ZoneTexte nom="description" label="Description" required maxLength={3000} defaultValue={p?.description} etat={etat} aide="Évitez tout message incitant à boire en excès ou prêtant des vertus à l’alcool." />
      <Champ nom="aromes" label="Arômes" maxLength={500} defaultValue={p?.aromes} etat={etat} />
      <ZoneTexte nom="ingredients" label="Composition" rows={3} maxLength={500} defaultValue={p?.ingredients} etat={etat} aide="Pensez aux allergènes (lait, fruits à coque, sulfites)." />
      <Champ nom="origine" label="Origine" maxLength={100} defaultValue={p?.origine} etat={etat} />
      <div>
        <Case nom="visible" label="Visible sur le site" defaut={p?.visible ?? true} />
        <Case nom="mis_en_avant" label="Dans la sélection de l’accueil" aide="L’accueil affiche les 4 plus récents." defaut={p?.mis_en_avant ?? false} />
      </div>
      <Retour etat={etat} />
      <div className="flex flex-wrap gap-3">
        <button className="bouton bouton-noir" disabled={enCours || envoiPhotos}>
          {envoiPhotos ? "Envoi des photos en cours" : enCours ? "Enregistrement en cours" : p ? "Enregistrer" : "Ajouter le produit"}
        </button>
        <Link href="/admin" className="bouton bouton-contour">Annuler</Link>
      </div>
    </form>
  );
}
