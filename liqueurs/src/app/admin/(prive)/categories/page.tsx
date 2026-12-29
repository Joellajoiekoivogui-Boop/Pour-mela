import { supprimerCategorie } from "../../actions";
import { Avis } from "@/components/admin/Avis";
import { BoutonSupprimer } from "@/components/admin/BoutonSupprimer";
import { FormulaireCategorie } from "@/components/admin/FormulaireCategorie";
import { exigerAdmin } from "@/lib/supabase/serveur";
import type { Categorie } from "@/lib/types";

export default async function Categories({ searchParams }: { searchParams: Promise<{ fait?: string }> }) {
  const { fait } = await searchParams;
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase
    .from("categories").select("*, produits(count)").order("ordre").order("nom")
    .returns<(Categorie & { produits: { count: number }[] })[]>();
  if (error) throw new Error(error.message);
  const suivant = Math.max(0, ...data.map((c) => c.ordre)) + 1;
  return (
    <>
      <Avis fait={fait} textes={{ supprimee: "Catégorie supprimée.", utilisee: "Cette catégorie contient encore des produits. Déplacez-les ou supprimez-les d’abord." }} />
      <h1 className="text-4xl">Catégories</h1>
      <ul className="mt-8 border-t border-noir/15">
        {data.map((c) => {
          const n = c.produits[0].count;
          return (
            <li key={c.id} data-categorie={c.slug} className="flex items-start gap-2 border-b border-noir/15">
              <details className="min-w-0 grow">
                <summary className="flex min-h-16 flex-wrap items-baseline gap-x-4 py-4">
                  <span className="font-titre text-xl">{c.nom}</span>
                  <span className="text-sm text-encre-douce">{n === 0 ? "aucun produit" : `${n} produit${n > 1 ? "s" : ""}`}</span>
                  <span className="lien ml-auto text-sm">Modifier</span>
                </summary>
                <div className="pb-8"><FormulaireCategorie categorie={c} ordre={c.ordre} /></div>
              </details>
              <div className="py-2.5">
                <BoutonSupprimer cible={`« ${c.nom} »`} detail={n ? "Cette catégorie contient encore des produits : elle ne pourra être supprimée qu’une fois vide." : "Cette catégorie est vide. Elle sera effacée définitivement."} action={supprimerCategorie.bind(null, c.id)} />
              </div>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="titre-ajout" className="mt-14">
        <h2 id="titre-ajout" className="mb-6 text-2xl">Ajouter une catégorie</h2>
        <FormulaireCategorie key={data.length} ordre={suivant} />
      </section>
    </>
  );
}
