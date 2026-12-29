"use client";

import { useId } from "react";
import { enregistrerCategorie } from "@/app/admin/actions";
import { Champ, Retour } from "@/components/Champ";
import type { Categorie } from "@/lib/types";
import { useFormulaire } from "@/lib/useFormulaire";

export function FormulaireCategorie({ categorie: c, ordre }: { categorie?: Categorie; ordre: number }) {
  const { etat, enCours, onSubmit } = useFormulaire(enregistrerCategorie.bind(null, c?.id ?? null));
  const id = useId();
  return (
    <form onSubmit={onSubmit} noValidate className="grid max-w-3xl gap-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
        <Champ prefixe={id} nom="nom" label="Nom" required maxLength={60} defaultValue={c?.nom} etat={etat} />
        <Champ prefixe={id} nom="ordre" label="Position" inputMode="numeric" defaultValue={ordre} etat={etat} />
      </div>
      <Champ prefixe={id} nom="description" label="Description" maxLength={300} defaultValue={c?.description} etat={etat} aide="Affichée sur l’accueil." />
      <Retour etat={etat} />
      <div><button className="bouton bouton-noir" disabled={enCours}>{enCours ? "Enregistrement en cours" : c ? "Enregistrer" : "Ajouter la catégorie"}</button></div>
    </form>
  );
}
