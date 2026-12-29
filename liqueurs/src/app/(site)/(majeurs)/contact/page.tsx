import type { Metadata } from "next";
import { Suspense } from "react";
import { Coordonnees } from "@/components/Coordonnees";
import { FormulaireContact } from "@/components/FormulaireContact";
import { getParametres, getProduits } from "@/lib/donnees";

export const metadata: Metadata = {
  title: "Contact",
  description: "Téléphone, WhatsApp, adresse et formulaire de contact.",
  alternates: { canonical: "/contact" },
};

export default async function PageContact() {
  const [parametres, produits] = await Promise.all([getParametres(), getProduits()]);
  return (
    <div className="cadre pb-24 pt-12 lg:pt-20">
      <h1 className="text-5xl lg:text-6xl">Contact</h1>
      <p className="mt-4 max-w-xl text-lg text-cendre">Une question sur une bouteille, un prix ou une disponibilité ? Écrivez-nous.</p>
      <div className="mt-12 grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <section aria-label="Formulaire de contact">
          <Suspense><FormulaireContact produits={produits.map(({ slug, nom }) => ({ slug, nom }))} /></Suspense>
        </section>
        <section aria-label="Coordonnées"><Coordonnees parametres={parametres} /></section>
      </div>
    </div>
  );
}
