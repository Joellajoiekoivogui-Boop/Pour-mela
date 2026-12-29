import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { categoriesDemo, parametresDemo, produitsDemo } from "@/data/demo";
import { supabaseCle, supabaseConfigure, supabaseUrl } from "./supabase/config";
import type { Categorie, Parametres, Produit } from "./types";

export type ProduitCatalogue = Produit & { categorie: { nom: string; slug: string } };

/** Client public, sans session : ne voit que ce que la RLS ouvre à tous. */
const clientPublic = () =>
  createClient(supabaseUrl, supabaseCle, { auth: { persistSession: false, autoRefreshToken: false } });

function verifier<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  // Une panne doit se voir : on ne remplace jamais le vrai catalogue par la démonstration.
  if (error || data === null) throw new Error(`Lecture Supabase impossible : ${error?.message ?? "réponse vide"}`);
  return data;
}

export const getParametres = cache(async (): Promise<Parametres> => {
  if (!supabaseConfigure) return parametresDemo;
  return verifier(await clientPublic().from("parametres").select("*").single<Parametres>());
});

export const getCategories = cache(async (): Promise<Categorie[]> => {
  if (!supabaseConfigure) return categoriesDemo;
  return verifier(await clientPublic().from("categories").select("*").order("ordre").order("nom").returns<Categorie[]>());
});

/** Produits visibles uniquement, du plus récent au plus ancien. */
export const getProduits = cache(async (): Promise<ProduitCatalogue[]> => {
  if (!supabaseConfigure) {
    return produitsDemo
      .map((p) => ({ ...p, categorie: categoriesDemo.find((c) => c.id === p.categorie_id)! }))
      .toReversed();
  }
  return verifier(
    await clientPublic()
      .from("produits")
      .select("*, categorie:categories(nom, slug)")
      .eq("visible", true)
      .order("cree_le", { ascending: false })
      .returns<ProduitCatalogue[]>(),
  );
});

export async function getProduit(slug: string): Promise<ProduitCatalogue | undefined> {
  return (await getProduits()).find((p) => p.slug === slug);
}
