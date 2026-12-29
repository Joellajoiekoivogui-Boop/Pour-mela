"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const LIENS = [
  { href: "/catalogue", nom: "Catalogue" },
  { href: "/maison", nom: "La maison" },
  { href: "/contact", nom: "Contact" },
];

export function EnTete({ nom }: { nom: string }) {
  const chemin = usePathname();
  // Le menu mobile se referme de lui-même quand la page change.
  const [ouvertSur, setOuvertSur] = useState<string | null>(null);
  const ouvert = ouvertSur === chemin;

  return (
    <header
      className="masque-mineurs sticky top-0 z-30 border-b border-ivoire/10 bg-noir"
      onKeyDown={(e) => e.key === "Escape" && setOuvertSur(null)}
    >
      <div className="cadre flex h-16 items-center justify-between gap-4 md:h-20">
        <Link href="/" className="font-titre text-xl leading-tight md:text-2xl">{nom}</Link>
        <nav aria-label="Navigation principale">
          <button
            type="button"
            className="-mr-2 grid size-11 place-items-center md:hidden"
            aria-expanded={ouvert}
            aria-controls="menu"
            aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOuvertSur(ouvert ? null : chemin)}
          >
            {ouvert ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
          <ul
            id="menu"
            className={`${ouvert ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col border-b border-ivoire/10 bg-noir px-5 pb-4 md:static md:flex md:flex-row md:gap-10 md:border-0 md:p-0`}
          >
            {LIENS.map(({ href, nom }) => {
              const actif = chemin.startsWith(href);
              return (
                <li key={href} className="border-t border-ivoire/10 md:border-0">
                  <Link
                    href={href}
                    aria-current={actif ? "page" : undefined}
                    className={`block py-4 text-lg transition-colors hover:text-or md:py-2 md:text-base ${actif ? "text-or" : ""}`}
                  >
                    {nom}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
