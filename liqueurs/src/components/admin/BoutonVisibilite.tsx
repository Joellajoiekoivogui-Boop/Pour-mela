"use client";

import { useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { basculerVisibilite } from "@/app/admin/actions";

export function BoutonVisibilite({ id, nom, visible }: { id: string; nom: string; visible: boolean }) {
  const [enCours, demarrer] = useTransition();
  const Icone = visible ? Eye : EyeOff;
  return (
    <button
      type="button" role="switch" aria-checked={visible} aria-label={`${nom} visible sur le site`} disabled={enCours}
      onClick={() => demarrer(() => basculerVisibilite(id, !visible))}
      className={`inline-flex min-h-11 items-center gap-2 border px-3 text-sm disabled:opacity-50 ${visible ? "border-noir/40" : "border-dashed border-noir/40 text-encre-douce"}`}
    >
      <Icone size={16} aria-hidden /> {visible ? "Visible" : "Masqué"}
    </button>
  );
}
