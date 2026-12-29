import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { supabaseCle, supabaseConfigure, supabaseUrl } from "./config";

/** Client lié à la session de l'administrateur (cookies). */
export async function clientSession() {
  const magasin = await cookies();
  return createServerClient(supabaseUrl, supabaseCle, {
    cookies: {
      getAll: () => magasin.getAll(),
      setAll: (liste) => {
        try {
          liste.forEach(({ name, value, options }) => magasin.set(name, value, options));
        } catch {
          // Appel depuis un composant serveur : proxy.ts se charge de rafraîchir la session.
        }
      },
    },
  });
}

/**
 * À appeler dans CHAQUE page et action d'administration.
 * La base refuse de toute façon les écritures aux non-administrateurs (RLS).
 */
export const exigerAdmin = cache(async () => {
  if (!supabaseConfigure) redirect("/admin/connexion");
  const supabase = await clientSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/connexion");
  const { data, error } = await supabase.from("administrateurs").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`Vérification des droits impossible : ${error.message}`);
  if (!data) redirect("/admin/connexion?refus=1");
  return { supabase, user };
});
