"use client";

import { seConnecter } from "@/app/admin/actions";
import { Champ, Retour } from "@/components/Champ";
import { useFormulaire } from "@/lib/useFormulaire";

export function FormulaireConnexion({ refus }: { refus: boolean }) {
  const { etat, enCours, onSubmit } = useFormulaire(
    seConnecter,
    refus ? { ok: false, message: "Ce compte n’a pas les droits d’administration." } : null,
  );
  return (
    <form onSubmit={onSubmit} className="mt-8 grid gap-5">
      <Champ nom="email" label="E-mail" type="email" autoComplete="username" required />
      <Champ nom="motdepasse" label="Mot de passe" type="password" autoComplete="current-password" required />
      <Retour etat={etat} />
      <button className="bouton bouton-noir" disabled={enCours}>{enCours ? "Connexion en cours" : "Se connecter"}</button>
    </form>
  );
}
