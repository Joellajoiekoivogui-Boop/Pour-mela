import Link from "next/link";
import type { Parametres } from "@/lib/types";

export function PiedDePage({ parametres: p }: { parametres: Parametres }) {
  return (
    <footer className="masque-mineurs border-t border-ivoire/10 bg-noir">
      <div className="cadre grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-titre text-2xl">{p.nom}</p>
          <p className="mt-3 max-w-sm text-cendre">{p.slogan}</p>
        </div>
        <ul className="space-y-1">
          <li><Link className="inline-block py-1.5 hover:text-or" href="/catalogue">Catalogue</Link></li>
          <li><Link className="inline-block py-1.5 hover:text-or" href="/maison">La maison</Link></li>
          <li><Link className="inline-block py-1.5 hover:text-or" href="/contact">Contact</Link></li>
        </ul>
        <ul className="space-y-1">
          <li><Link className="inline-block py-1.5 hover:text-or" href="/mentions-legales">Mentions légales</Link></li>
          <li><Link className="inline-block py-1.5 hover:text-or" href="/confidentialite">Confidentialité</Link></li>
          <li><Link className="inline-block py-1.5 hover:text-or" href="/admin" prefetch={false}>Administration</Link></li>
        </ul>
      </div>
      <div className="border-t border-ivoire/10">
        <p className="cadre py-6 text-sm text-cendre">
          L’abus d’alcool est dangereux pour la santé, à consommer avec modération. Interdit aux moins de {p.age_minimum} ans.
          Déconseillé aux femmes enceintes. Ne pas conduire après avoir bu.
        </p>
      </div>
    </footer>
  );
}
