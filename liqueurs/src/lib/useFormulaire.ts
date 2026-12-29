"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { Resultat } from "./types";

/**
 * Relie un formulaire à une action serveur sans vider les champs après l'envoi
 * (React réinitialise les formulaires passés à « action », même en cas d'erreur).
 */
export function useFormulaire(action: (precedent: Resultat, form: FormData) => Promise<Resultat>, initial: Resultat = null) {
  const [etat, envoyer, enCours] = useActionState(action, initial);
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(() => envoyer(form));
  }
  return { etat, enCours, onSubmit };
}
