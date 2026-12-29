"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { envoyerMessage } from "@/app/(site)/(majeurs)/contact/actions";
import { useFormulaire } from "@/lib/useFormulaire";
import { Champ, Retour, ZoneTexte } from "./Champ";

export function FormulaireContact({ produits }: { produits: { slug: string; nom: string }[] }) {
  const { etat, enCours, onSubmit } = useFormulaire(envoyerMessage);
  const slug = useSearchParams().get("produit");
  const produit = produits.find((p) => p.slug === slug);

  if (etat?.ok) return <div className="text-xl"><Retour etat={etat} /></div>;
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <Champ nom="nom" label="Nom" autoComplete="name" required maxLength={100} etat={etat} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Champ nom="email" label="E-mail" type="email" autoComplete="email" maxLength={200} etat={etat} />
        <Champ nom="telephone" label="Téléphone" type="tel" autoComplete="tel" maxLength={40} etat={etat} />
      </div>
      <ZoneTexte
        key={produit?.slug} nom="message" label="Message" required maxLength={3000} rows={6} etat={etat}
        defaultValue={produit ? `Bonjour, je souhaite des informations sur la liqueur « ${produit.nom} ».\n` : ""}
      />
      <div aria-hidden className="absolute -left-[999rem]">
        <label>Ne pas remplir <input name="site_web" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <Retour etat={etat} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button className="bouton bouton-or" disabled={enCours}>{enCours ? "Envoi en cours" : "Envoyer le message"}</button>
        <p className="text-sm text-cendre">Vos données servent à vous répondre. <Link className="lien" href="/confidentialite">En savoir plus</Link></p>
      </div>
    </form>
  );
}
