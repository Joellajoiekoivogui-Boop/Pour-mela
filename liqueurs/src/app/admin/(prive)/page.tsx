import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { supprimerProduit } from "../actions";
import { Avis } from "@/components/admin/Avis";
import { BoutonSupprimer } from "@/components/admin/BoutonSupprimer";
import { BoutonVisibilite } from "@/components/admin/BoutonVisibilite";
import { PhotoProduit } from "@/components/PhotoProduit";
import type { ProduitCatalogue } from "@/lib/donnees";
import { exigerAdmin } from "@/lib/supabase/serveur";
import { formaterPrix } from "@/lib/texte";
import type { Parametres } from "@/lib/types";

export default async function ListeProduits({ searchParams }: { searchParams: Promise<{ fait?: string }> }) {
  const { fait } = await searchParams;
  const { supabase } = await exigerAdmin();
  const [produits, parametres] = await Promise.all([
    supabase.from("produits").select("*, categorie:categories(nom, slug)").order("cree_le", { ascending: false }).returns<ProduitCatalogue[]>(),
    supabase.from("parametres").select("*").single<Parametres>(),
  ]);
  if (produits.error || parametres.error) throw new Error((produits.error ?? parametres.error)!.message);
  const p = parametres.data;
  const manquants = [
    !p.telephone && "téléphone", !p.whatsapp && "WhatsApp", !p.adresse && "adresse",
    !(p.raison_sociale && p.immatriculation && p.responsable && p.hebergeur) && "mentions légales",
    p.demonstration && "bandeau de démonstration à retirer",
  ].filter(Boolean);

  return (
    <>
      <Avis fait={fait} textes={{ ajoute: "Produit ajouté au catalogue.", modifie: "Produit modifié.", supprime: "Produit supprimé." }} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Produits <span className="text-encre-douce">({produits.data.length})</span></h1>
        <Link href="/admin/produits/nouveau" className="bouton bouton-noir"><Plus size={18} aria-hidden /> Ajouter un produit</Link>
      </div>
      {manquants.length > 0 && (
        <p className="mt-6 bg-ivoire-ombre px-5 py-4">
          Avant d’ouvrir le site au public, il reste à régler : {manquants.join(", ")}.{" "}
          <Link href="/admin/parametres" className="lien">Compléter les paramètres</Link>
        </p>
      )}
      {produits.data.length === 0 ? (
        <p className="mt-12 text-lg">Aucun produit pour l’instant. Ajoutez le premier pour ouvrir le catalogue.</p>
      ) : (
        <ul className="mt-8 border-t border-noir/15">
          {produits.data.map((x) => (
            <li key={x.id} data-produit={x.slug} className="grid grid-cols-[4rem_1fr] items-center gap-x-4 gap-y-2 border-b border-noir/15 py-3 md:grid-cols-[4rem_1fr_auto_auto]">
              <span className={`relative block h-20 w-16 overflow-hidden ${x.visible ? "" : "opacity-40"}`}>
                <PhotoProduit chemin={x.photos[0]} alt="" sizes="4rem" />
              </span>
              <div className="min-w-0">
                <Link href={`/admin/produits/${x.id}`} className="font-titre text-xl hover:underline">{x.nom}</Link>
                <p className="text-sm text-encre-douce">{x.categorie.nom}{x.mis_en_avant && ", en sélection sur l’accueil"}</p>
              </div>
              <p className="col-start-2 tabular-nums md:col-start-auto md:px-6 md:text-right">{formaterPrix(x.prix, p.devise)}</p>
              <div className="col-start-2 flex items-center gap-1 md:col-start-auto">
                <BoutonVisibilite id={x.id} nom={x.nom} visible={x.visible} />
                <Link href={`/admin/produits/${x.id}`} aria-label={`Modifier ${x.nom}`} className="grid size-11 place-items-center hover:bg-noir/10"><Pencil size={18} aria-hidden /></Link>
                <BoutonSupprimer cible={`« ${x.nom} »`} detail="La fiche et ses photos seront effacées définitivement. Pour la retirer du site sans la perdre, masquez-la." action={supprimerProduit.bind(null, x.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
