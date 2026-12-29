"use client";

import { useState } from "react";
import { PhotoProduit } from "./PhotoProduit";

export function Galerie({ photos, nom }: { photos: string[]; nom: string }) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div className="relative aspect-4/5 overflow-hidden bg-fusain">
        <PhotoProduit chemin={photos[active]} alt={`Bouteille ${nom}`} sizes="(min-width: 64rem) 42rem, 100vw" prioritaire />
      </div>
      {photos.length > 1 && (
        <ul className="mt-3 flex gap-3">
          {photos.map((p, i) => (
            <li key={p}>
              <button
                type="button" aria-label={`Photo ${i + 1} sur ${photos.length}`} aria-pressed={i === active} onClick={() => setActive(i)}
                className="relative block h-20 w-16 overflow-hidden border border-transparent opacity-60 transition-opacity hover:opacity-100 aria-pressed:border-or aria-pressed:opacity-100"
              >
                <PhotoProduit chemin={p} alt="" sizes="4rem" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
