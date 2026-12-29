import { redirect } from "next/navigation";
import Link from "next/link";
import { FormulaireConnexion } from "@/components/admin/FormulaireConnexion";
import { getParametres } from "@/lib/donnees";
import { supabaseConfigure } from "@/lib/supabase/config";
import { clientSession } from "@/lib/supabase/serveur";

export default async function Connexion({ searchParams }: { searchParams: Promise<{ refus?: string }> }) {
  const { refus } = await searchParams;
  const { nom } = await getParametres();
  if (supabaseConfigure && !refus) {
    const { data: { user } } = await (await clientSession()).auth.getUser();
    if (user) redirect("/admin");
  }
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-6 py-12">
      <p className="text-or-sombre">{nom}</p>
      <h1 className="mt-2 text-4xl">Administration</h1>
      {supabaseConfigure ? (
        <FormulaireConnexion refus={Boolean(refus)} />
      ) : (
        <div className="mt-6 space-y-3 text-lg">
          <p>L’administration s’ouvre une fois Supabase configuré. Le site affiche pour l’instant le catalogue de démonstration.</p>
          <p>Les étapes sont décrites dans le fichier README.md du projet.</p>
        </div>
      )}
      <p className="mt-10"><Link className="lien" href="/">Retour au site</Link></p>
    </main>
  );
}
