import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { seDeconnecter } from "../actions";
import { NavigationAdmin } from "@/components/admin/NavigationAdmin";
import { exigerAdmin } from "@/lib/supabase/serveur";

export default async function PriveLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await exigerAdmin();
  const { count } = await supabase.from("messages").select("id", { count: "exact", head: true }).eq("lu", false);
  return (
    <>
      <header className="border-b border-noir/15">
        <div className="cadre flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-3">
          <Link href="/admin" className="font-titre text-2xl">Administration</Link>
          <div className="order-2 flex items-center gap-1 lg:order-3">
            <Link href="/" target="_blank" className="flex min-h-11 items-center gap-2 px-3 text-sm hover:underline"><ExternalLink size={16} aria-hidden /> Voir le site</Link>
            <form action={seDeconnecter}>
              <button className="flex min-h-11 items-center gap-2 px-3 text-sm hover:underline"><LogOut size={16} aria-hidden /> <span className="max-sm:sr-only">Se déconnecter</span></button>
            </form>
          </div>
          <NavigationAdmin nonLus={count ?? 0} />
        </div>
      </header>
      <main className="cadre py-10 lg:py-14">{children}</main>
    </>
  );
}
