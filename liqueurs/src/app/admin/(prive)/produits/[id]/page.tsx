import { notFound } from "next/navigation";
import { FormulaireProduit } from "@/components/admin/FormulaireProduit";
import { exigerAdmin } from "@/lib/supabase/serveur";
import type { Categorie, Produit } from "@/lib/types";
import { estUuid } from "@/lib/validation";

export default async function ModifierProduit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await exigerAdmin();
  if (!estUuid(id)) notFound();
  const [produit, categories] = await Promise.all([
    supabase.from("produits").select("*").eq("id", id).maybeSingle<Produit>(),
    supabase.from("categories").select("*").order("ordre").returns<Categorie[]>(),
  ]);
  if (produit.error || categories.error) throw new Error((produit.error ?? categories.error)!.message);
  if (!produit.data) notFound();
  return (
    <>
      <h1 className="text-4xl">Modifier « {produit.data.nom} »</h1>
      <FormulaireProduit categories={categories.data} produit={produit.data} />
    </>
  );
}
