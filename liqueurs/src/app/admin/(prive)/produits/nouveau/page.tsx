import Link from "next/link";
import { FormulaireProduit } from "@/components/admin/FormulaireProduit";
import { exigerAdmin } from "@/lib/supabase/serveur";
import type { Categorie } from "@/lib/types";

export default async function NouveauProduit() {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("categories").select("*").order("ordre").returns<Categorie[]>();
  if (error) throw new Error(error.message);
  return (
    <>
      <h1 className="text-4xl">Ajouter un produit</h1>
      {data.length
        ? <FormulaireProduit categories={data} />
        : <p className="mt-6 text-lg">Créez d’abord une catégorie. <Link className="lien" href="/admin/categories">Gérer les catégories</Link></p>}
    </>
  );
}
