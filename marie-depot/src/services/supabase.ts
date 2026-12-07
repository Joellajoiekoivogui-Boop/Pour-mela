/**
 * Client Supabase. Configuré par les variables d'environnement Vite (voir .env.example).
 * Seule la clé publique (« publishable » ou ancienne « anon ») va dans le frontend :
 * la clé de service ne doit JAMAIS apparaître ici (§8). La sécurité repose sur la RLS.
 * Sans configuration, l'application fonctionne en mode local (supabase = null).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null

export const isSupabaseConfigured = supabase !== null
