import { Mail, Phone } from "lucide-react";
import { marquerMessage, supprimerMessage } from "../../actions";
import { Avis } from "@/components/admin/Avis";
import { BoutonSupprimer } from "@/components/admin/BoutonSupprimer";
import { exigerAdmin } from "@/lib/supabase/serveur";
import { lienTelephone } from "@/lib/texte";
import type { Message } from "@/lib/types";

const LIMITE = 200;
const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });

export default async function Messages({ searchParams }: { searchParams: Promise<{ fait?: string }> }) {
  const { fait } = await searchParams;
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("messages").select("*").order("cree_le", { ascending: false }).limit(LIMITE).returns<Message[]>();
  if (error) throw new Error(error.message);
  return (
    <>
      <Avis fait={fait} textes={{ supprime: "Message supprimé." }} />
      <h1 className="text-4xl">Messages</h1>
      {data.length === LIMITE && <p className="mt-4 text-encre-douce">Les {LIMITE} messages les plus récents sont affichés.</p>}
      {data.length === 0 ? (
        <p className="mt-8 text-lg">Aucun message. Ceux du formulaire de contact arriveront ici.</p>
      ) : (
        <ul className="mt-8 border-t border-noir/15">
          {data.map((m) => (
            <li key={m.id} className="grid gap-4 border-b border-noir/15 py-6 lg:grid-cols-[18rem_1fr_auto] lg:gap-8">
              <div className="min-w-0 wrap-anywhere">
                <p className={`text-lg ${m.lu ? "" : "font-semibold"}`}>{m.nom}{!m.lu && <span className="ml-2 bg-or px-2 py-0.5 text-sm font-normal">Nouveau</span>}</p>
                <p className="text-sm text-encre-douce">{date.format(new Date(m.cree_le))} (heure GMT)</p>
                {m.email && <p className="mt-2"><a className="lien inline-flex items-center gap-2" href={`mailto:${m.email}`}><Mail size={16} aria-hidden />{m.email}</a></p>}
                {m.telephone && <p className="mt-2"><a className="lien inline-flex items-center gap-2" href={lienTelephone(m.telephone) ?? undefined}><Phone size={16} aria-hidden />{m.telephone}</a></p>}
              </div>
              <p className="max-w-prose whitespace-pre-line wrap-anywhere">{m.message}</p>
              <div className="flex items-start gap-1">
                <form action={marquerMessage.bind(null, m.id, !m.lu)}>
                  <button className="min-h-11 border border-noir/40 px-3 text-sm hover:border-noir">{m.lu ? "Marquer non lu" : "Marquer lu"}</button>
                </form>
                <BoutonSupprimer cible={`le message de ${m.nom}`} detail="Le message et les coordonnées de son auteur seront effacés définitivement." action={supprimerMessage.bind(null, m.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
