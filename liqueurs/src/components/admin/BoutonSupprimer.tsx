"use client";

import { useRef, useTransition } from "react";
import { Trash2 } from "lucide-react";

/** Demande confirmation avant une suppression définitive. */
export function BoutonSupprimer({ cible, detail, action }: { cible: string; detail: string; action: () => Promise<void> }) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [enCours, demarrer] = useTransition();
  return (
    <>
      <button type="button" onClick={() => dialogue.current?.showModal()} aria-label={`Supprimer ${cible}`} className="grid size-11 place-items-center text-[#9c2f24] hover:bg-[#9c2f24]/10">
        <Trash2 size={18} aria-hidden />
      </button>
      <dialog ref={dialogue} aria-label={`Supprimer ${cible} ?`} className="m-auto w-[min(28rem,calc(100vw-2.500rem))] bg-ivoire p-7 text-left text-noir backdrop:bg-noir/70">
        <h2 className="text-2xl">Supprimer {cible} ?</h2>
        <p className="mt-3">{detail}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button" disabled={enCours} onClick={() => demarrer(async () => { await action(); dialogue.current?.close(); })}
            className="bouton bg-[#9c2f24] text-ivoire hover:bg-[#7e251c]"
          >
            {enCours ? "Suppression en cours" : "Supprimer"}
          </button>
          <button type="button" onClick={() => dialogue.current?.close()} className="bouton bouton-contour">Annuler</button>
        </div>
      </dialog>
    </>
  );
}
