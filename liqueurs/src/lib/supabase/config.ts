export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseCle = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Faux : le site affiche le catalogue de démonstration et l'administration est fermée. */
export const supabaseConfigure = Boolean(supabaseUrl && supabaseCle);
