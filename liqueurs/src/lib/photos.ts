import { supabaseUrl } from "./supabase/config";

export const COMPARTIMENT = "produits";

export function urlPhoto(chemin: string): string {
  return chemin.startsWith("/") ? chemin : `${supabaseUrl}/storage/v1/object/public/${COMPARTIMENT}/${chemin}`;
}
