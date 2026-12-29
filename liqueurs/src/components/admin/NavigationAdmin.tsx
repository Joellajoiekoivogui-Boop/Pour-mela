"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavigationAdmin({ nonLus }: { nonLus: number }) {
  const chemin = usePathname();
  const liens = [
    { href: "/admin", nom: "Produits", actif: chemin === "/admin" || chemin.startsWith("/admin/produits") },
    { href: "/admin/categories", nom: "Catégories", actif: chemin.startsWith("/admin/categories") },
    { href: "/admin/messages", nom: "Messages", actif: chemin.startsWith("/admin/messages"), nombre: nonLus },
    { href: "/admin/parametres", nom: "Paramètres", actif: chemin.startsWith("/admin/parametres") },
  ];
  return (
    <nav aria-label="Administration" className="order-3 -mx-3 w-full overflow-x-auto lg:order-2 lg:w-auto lg:grow">
      <ul className="flex">
        {liens.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href} aria-current={l.actif ? "page" : undefined}
              className={`flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 underline-offset-8 hover:underline ${l.actif ? "font-semibold underline decoration-or decoration-2" : ""}`}
            >
              {l.nom}
              {!!l.nombre && <span className="bg-noir px-1.5 text-xs leading-5 text-ivoire">{l.nombre}<span className="sr-only"> non lus</span></span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
