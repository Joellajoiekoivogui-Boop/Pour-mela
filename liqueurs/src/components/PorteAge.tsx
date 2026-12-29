"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { calculerAge, COOKIE_AGE, DUREE_COOKIE_AGE } from "@/lib/age";

const CLE_REFUS = "acces_refuse";
const sansAbonnement = () => () => {};

/** Demande la date de naissance. Elle est comparée sur l'appareil, jamais envoyée ni conservée. */
export function PorteAge({ ageMinimum, nom }: { ageMinimum: number; nom: string }) {
  const refusAnterieur = useSyncExternalStore(
    sansAbonnement,
    () => sessionStorage.getItem(CLE_REFUS) === String(ageMinimum),
    () => false,
  );
  const [refus, setRefus] = useState(false);
  const [erreur, setErreur] = useState("");

  function verifier(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nombre = (cle: string) => Number.parseInt(String(f.get(cle)), 10);
    const age = calculerAge(nombre("jour"), nombre("mois"), nombre("annee"), new Date());
    if (age === null) {
      setErreur("Cette date n’existe pas. Vérifiez le jour, le mois et l’année sur quatre chiffres.");
      return;
    }
    if (age < ageMinimum) {
      sessionStorage.setItem(CLE_REFUS, String(ageMinimum));
      setRefus(true);
      return;
    }
    document.cookie = `${COOKIE_AGE}=${ageMinimum}; path=/; max-age=${DUREE_COOKIE_AGE}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    document.documentElement.dataset.majeur = "oui";
    window.scrollTo(0, 0);
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="porte-titre" className="porte-age fixed inset-0 z-50 overflow-y-auto bg-noir">
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-6 py-12">
        <p className="font-titre text-xl text-or">{nom}</p>
        {refus || refusAnterieur ? (
          <div role="alert">
            <h1 id="porte-titre" className="mt-8 text-4xl">Accès réservé aux adultes</h1>
            <p className="mt-4 text-cendre">Ce catalogue présente des boissons alcoolisées. Il faut avoir {ageMinimum} ans révolus pour le consulter.</p>
          </div>
        ) : (
          <>
            <h1 id="porte-titre" className="mt-8 text-4xl">Quelle est votre date de naissance ?</h1>
            <p className="mt-4 text-cendre">
              Ce catalogue présente des boissons alcoolisées. Il est réservé aux personnes de {ageMinimum} ans et plus.
            </p>
            <form onSubmit={verifier} noValidate className="mt-8">
              <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-3">
                {[
                  { cle: "jour", nom: "Jour", ex: "JJ", max: 2, auto: "bday-day" },
                  { cle: "mois", nom: "Mois", ex: "MM", max: 2, auto: "bday-month" },
                  { cle: "annee", nom: "Année", ex: "AAAA", max: 4, auto: "bday-year" },
                ].map((c) => (
                  <label key={c.cle} className="block">
                    <span className="mb-2 block text-sm">{c.nom}</span>
                    <input
                      name={c.cle} inputMode="numeric" maxLength={c.max} placeholder={c.ex} autoComplete={c.auto}
                      aria-invalid={erreur ? true : undefined} aria-describedby={erreur ? "porte-erreur" : undefined}
                      className="champ text-center tabular-nums"
                    />
                  </label>
                ))}
              </div>
              {erreur && <p id="porte-erreur" role="alert" className="mt-3 text-sm text-[#f0a59b]">{erreur}</p>}
              <button className="bouton bouton-or mt-6 w-full">Entrer</button>
            </form>
            <noscript><p className="mt-4">Activez JavaScript pour vérifier votre âge et accéder au catalogue.</p></noscript>
            <p className="mt-6 text-sm text-cendre">
              Votre date de naissance reste sur votre appareil : elle n’est ni envoyée, ni enregistrée.
            </p>
          </>
        )}
        <p className="mt-10 flex gap-6 border-t border-ivoire/15 pt-5 text-sm">
          <Link className="lien" href="/mentions-legales">Mentions légales</Link>
          <Link className="lien" href="/confidentialite">Confidentialité</Link>
        </p>
      </div>
    </div>
  );
}
