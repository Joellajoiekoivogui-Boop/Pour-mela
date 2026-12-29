import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseCle, supabaseConfigure, supabaseUrl } from "@/lib/supabase/config";

// Rafraîchit la session et barre l'entrée de l'administration aux visiteurs non connectés.
// Les droits d'administrateur sont ensuite vérifiés par exigerAdmin() et par la RLS.
export async function proxy(request: NextRequest) {
  let reponse = NextResponse.next({ request });
  if (!supabaseConfigure) return reponse;
  const supabase = createServerClient(supabaseUrl, supabaseCle, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (liste) => {
        liste.forEach(({ name, value }) => request.cookies.set(name, value));
        reponse = NextResponse.next({ request });
        liste.forEach(({ name, value, options }) => reponse.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && request.nextUrl.pathname !== "/admin/connexion") {
    return NextResponse.redirect(new URL("/admin/connexion", request.url));
  }
  return reponse;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
