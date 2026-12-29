"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { COMPARTIMENT } from "@/lib/photos";
import { clientSession, exigerAdmin } from "@/lib/supabase/serveur";
import { supabaseConfigure } from "@/lib/supabase/config";
import { lireCategorie, lireParametres, lireProduit, type Erreurs } from "@/lib/validation";
import type { Resultat } from "@/lib/types";

const DOUBLON = "23505"; // contrainte d'unicité PostgreSQL
const ENCORE_UTILISE = "23503"; // clé étrangère PostgreSQL

const aCorriger = (erreurs: Erreurs): Resultat => ({ ok: false, message: "Vérifiez les champs signalés.", erreurs });
const echec = (contexte: string, detail?: string): Resultat => {
  console.error(`Administration, ${contexte} :`, detail);
  return { ok: false, message: "L’enregistrement a échoué. Réessayez dans un instant." };
};
/** Régénère toutes les pages publiques : la modification est visible immédiatement. */
const publier = () => revalidatePath("/", "layout");

type Client = Awaited<ReturnType<typeof exigerAdmin>>["supabase"];
async function supprimerPhotos(supabase: Client, chemins: string[]) {
  const stockees = chemins.filter((c) => !c.startsWith("/"));
  if (!stockees.length) return;
  const { error } = await supabase.storage.from(COMPARTIMENT).remove(stockees);
  // Une photo orpheline n'affecte pas le site : on le signale sans bloquer.
  if (error) console.error("Photos non supprimées :", stockees, error.message);
}

// ─── Session ─────────────────────────────────────────────────────────────
export async function seConnecter(_: Resultat, form: FormData): Promise<Resultat> {
  if (!supabaseConfigure) return { ok: false, message: "Supabase n’est pas configuré." };
  const supabase = await clientSession();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("motdepasse") ?? ""),
  });
  if (error) {
    return {
      ok: false,
      message: error.status === 429 ? "Trop de tentatives. Patientez quelques minutes."
        : error.status === 400 ? "E-mail ou mot de passe incorrect."
        : "Connexion impossible pour le moment. Réessayez.",
    };
  }
  const { data: admin } = await supabase.from("administrateurs").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return { ok: false, message: "Ce compte n’a pas les droits d’administration." };
  }
  redirect("/admin");
}

export async function seDeconnecter() {
  await (await clientSession()).auth.signOut();
  redirect("/admin/connexion");
}

// ─── Produits ────────────────────────────────────────────────────────────
export async function enregistrerProduit(id: string | null, _: Resultat, form: FormData): Promise<Resultat> {
  const { supabase } = await exigerAdmin();
  const { donnees, erreurs } = lireProduit(form);
  if (Object.keys(erreurs).length) return aCorriger(erreurs);

  if (id === null) {
    const { error } = await supabase.from("produits").insert(donnees);
    if (error?.code === DOUBLON) return aCorriger({ nom: "Un produit porte déjà ce nom." });
    if (error) return echec("ajout d’un produit", error.message);
  } else {
    const { data: avant } = await supabase.from("produits").select("photos").eq("id", id).maybeSingle();
    if (!avant) return { ok: false, message: "Ce produit n’existe plus." };
    // L'adresse de la fiche ne change pas quand on renomme : les liens déjà partagés restent valides.
    const { slug: _slug, ...modifs } = donnees;
    const { data, error } = await supabase.from("produits").update(modifs).eq("id", id).select("id");
    if (error || !data.length) return echec("modification d’un produit", error?.message);
    await supprimerPhotos(supabase, (avant.photos as string[]).filter((c) => !donnees.photos.includes(c)));
  }
  publier();
  redirect(`/admin?fait=${id ? "modifie" : "ajoute"}`);
}

export async function basculerVisibilite(id: string, visible: boolean) {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("produits").update({ visible }).eq("id", id).select("id");
  if (error || !data.length) redirect("/admin?fait=echec");
  publier();
}

export async function supprimerProduit(id: string) {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("produits").delete().eq("id", id).select("photos");
  if (error || !data.length) redirect("/admin?fait=echec");
  await supprimerPhotos(supabase, data[0].photos);
  publier();
  redirect("/admin?fait=supprime");
}

// ─── Catégories ──────────────────────────────────────────────────────────
export async function enregistrerCategorie(id: string | null, _: Resultat, form: FormData): Promise<Resultat> {
  const { supabase } = await exigerAdmin();
  const { donnees, erreurs } = lireCategorie(form);
  if (Object.keys(erreurs).length) return aCorriger(erreurs);
  const { slug: _slug, ...modifs } = donnees;
  const { data, error } = id === null
    ? await supabase.from("categories").insert(donnees).select("id")
    : await supabase.from("categories").update(modifs).eq("id", id).select("id");
  if (error?.code === DOUBLON) return aCorriger({ nom: "Une catégorie porte déjà ce nom." });
  if (error || !data.length) return echec("catégorie", error?.message);
  publier();
  return { ok: true, message: id ? "Catégorie modifiée." : "Catégorie ajoutée." };
}

export async function supprimerCategorie(id: string) {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("categories").delete().eq("id", id).select("id");
  if (error?.code === ENCORE_UTILISE) redirect("/admin/categories?fait=utilisee");
  if (error || !data.length) redirect("/admin/categories?fait=echec");
  publier();
  redirect("/admin/categories?fait=supprimee");
}

// ─── Messages ────────────────────────────────────────────────────────────
export async function marquerMessage(id: string, lu: boolean) {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("messages").update({ lu }).eq("id", id).select("id");
  if (error || !data.length) redirect("/admin/messages?fait=echec");
  revalidatePath("/admin", "layout");
}

export async function supprimerMessage(id: string) {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("messages").delete().eq("id", id).select("id");
  if (error || !data.length) redirect("/admin/messages?fait=echec");
  revalidatePath("/admin", "layout");
  redirect("/admin/messages?fait=supprime");
}

// ─── Paramètres ──────────────────────────────────────────────────────────
export async function enregistrerParametres(_: Resultat, form: FormData): Promise<Resultat> {
  const { supabase } = await exigerAdmin();
  const { donnees, erreurs } = lireParametres(form);
  if (Object.keys(erreurs).length) return aCorriger(erreurs);
  const { data, error } = await supabase.from("parametres").update(donnees).eq("id", true).select("id");
  if (error || !data.length) return echec("paramètres", error?.message);
  publier();
  return { ok: true, message: "Paramètres enregistrés. Le site est à jour." };
}
