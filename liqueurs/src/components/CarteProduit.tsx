import Link from "next/link";
import type { ProduitCatalogue } from "@/lib/donnees";
import { formaterPrix } from "@/lib/texte";
import { PhotoProduit } from "./PhotoProduit";

export function CarteProduit({ produit: p, devise, prioritaire }: { produit: ProduitCatalogue; devise: string; prioritaire?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col bg-fusain">
      <div className="relative aspect-4/5 overflow-hidden">
        <PhotoProduit
          chemin={p.photos[0]} alt={`Bouteille ${p.nom}`} prioritaire={prioritaire}
          sizes="(min-width: 82rem) 19rem, (min-width: 64rem) 25vw, (min-width: 40rem) 33vw, 50vw"
          className="transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
      </div>
      <div className="flex grow flex-col p-4 sm:p-5">
        <h3 className="text-lg leading-snug sm:text-2xl">
          <Link href={`/catalogue/${p.slug}`} className="after:absolute after:inset-0 after:border after:border-transparent after:transition-colors group-hover:after:border-or">
            {p.nom}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-cendre">{p.categorie.nom}</p>
        {p.accroche && <p className="mt-3 hidden text-ivoire/85 sm:block">{p.accroche}</p>}
        <p className="mt-auto pt-4 text-or sm:text-lg">{formaterPrix(p.prix, devise)}</p>
      </div>
    </article>
  );
}
