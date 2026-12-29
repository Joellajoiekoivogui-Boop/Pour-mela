import { FormulaireParametres } from "@/components/admin/FormulaireParametres";
import { exigerAdmin } from "@/lib/supabase/serveur";
import type { Parametres } from "@/lib/types";

export default async function PageParametres() {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("parametres").select("*").single<Parametres>();
  if (error) throw new Error(error.message);
  return (
    <>
      <h1 className="text-4xl">Paramètres du site</h1>
      <FormulaireParametres parametres={data} />
    </>
  );
}
