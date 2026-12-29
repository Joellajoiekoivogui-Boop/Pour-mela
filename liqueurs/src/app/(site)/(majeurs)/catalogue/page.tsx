import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalogue, GrilleProduits } from "@/components/Catalogue";
import { getCategories, getParametres, getProduits } from "@/lib/donnees";

export const metadata: Metadata = {
  title: "Catalogue",
  description: "Toutes nos liqueurs : recherche, familles, fiches détaillées et prix indicatifs. Réservé aux personnes majeures.",
  alternates: { canonical: "/catalogue" },
};

export default async function PageCatalogue() {
  const [produits, categories, { devise }] = await Promise.all([getProduits(), getCategories(), getParametres()]);
  const utiles = categories.filter((c) => produits.some((p) => p.categorie_id === c.id));
  return (
    <div className="cadre pb-24 pt-12 lg:pt-20">
      <h1 className="text-5xl lg:text-6xl">Le catalogue</h1>
      <p className="mt-4 max-w-xl text-lg text-cendre">Les prix sont donnés à titre indicatif et vous sont confirmés lors de votre demande.</p>
      {/* Le repli contient déjà toute la grille : lisible par les moteurs de recherche. */}
      <Suspense fallback={<div className="mt-10"><GrilleProduits produits={produits} devise={devise} /></div>}>
        <Catalogue produits={produits} categories={utiles} devise={devise} />
      </Suspense>
    </div>
  );
}
