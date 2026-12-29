"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseCle, supabaseUrl } from "./config";

/** Client du navigateur : ne sert qu'au téléversement des photos par l'administrateur. */
export const clientNavigateur = () => createBrowserClient(supabaseUrl, supabaseCle);
