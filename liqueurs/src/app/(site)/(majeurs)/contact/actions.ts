"use server";

import { createClient } from "@supabase/supabase-js";
import { supabaseCle, supabaseConfigure, supabaseUrl } from "@/lib/supabase/config";
import { lireMessage } from "@/lib/validation";
import type { Resultat } from "@/lib/types";

export async function envoyerMessage(_: Resultat, form: FormData): Promise<Resultat> {
  // Champ piège, invisible pour les visiteurs : seuls les robots le remplissent.
  if (form.get("site_web")) return { ok: true, message: "Votre message est bien arrivé." };

  const { donnees: d, erreurs } = lireMessage(form);
  if (Object.keys(erreurs).length) return { ok: false, message: "Vérifiez les champs signalés.", erreurs };
  if (!supabaseConfigure) {
    return { ok: false, message: "Message non envoyé : le formulaire n’est pas actif sur cette version de démonstration." };
  }

  const supabase = createClient(supabaseUrl, supabaseCle, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.rpc("envoyer_message", {
    p_nom: d.nom, p_email: d.email, p_telephone: d.telephone, p_message: d.message,
  });
  if (error?.message === "trop_de_messages") {
    return { ok: false, message: "Trop de messages reçus récemment. Réessayez dans une heure, ou appelez-nous." };
  }
  if (error) {
    console.error("Envoi du message :", error.message);
    return { ok: false, message: "Le message n’a pas pu être envoyé. Réessayez dans quelques minutes." };
  }
  return { ok: true, message: "Votre message est bien arrivé. Nous vous répondrons aux coordonnées indiquées." };
}
