"use client";

import { useState, type ChangeEvent } from "react";
import { ArrowLeft, ImagePlus, X } from "lucide-react";
import { PhotoProduit } from "@/components/PhotoProduit";
import { preparerPhoto } from "@/lib/image";
import { COMPARTIMENT } from "@/lib/photos";
import { clientNavigateur } from "@/lib/supabase/navigateur";
import { MAX_PHOTOS } from "@/lib/validation";

/** Les photos partent directement vers Supabase Storage ; le formulaire ne transmet que leur nom. */
export function ChampPhotos({ initiales, erreur, onEnvoi }: { initiales: string[]; erreur?: string; onEnvoi: (enCours: boolean) => void }) {
  const [photos, setPhotos] = useState(initiales);
  const [enCours, setEnCours] = useState(false);
  const [echecs, setEchecs] = useState<string[]>([]);

  async function ajouter(e: ChangeEvent<HTMLInputElement>) {
    const champ = e.target;
    const fichiers = [...(champ.files ?? [])];
    const place = MAX_PHOTOS - photos.length;
    const erreurs = fichiers.slice(place).map((f) => `${f.name} : ${MAX_PHOTOS} photos au maximum`);
    setEnCours(true);
    onEnvoi(true);
    const supabase = clientNavigateur();
    for (const fichier of fichiers.slice(0, place)) {
      try {
        const { blob, extension } = await preparerPhoto(fichier);
        const nom = `${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from(COMPARTIMENT).upload(nom, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (error) throw new Error("envoi refusé ou interrompu, réessayez");
        setPhotos((liste) => [...liste, nom]);
      } catch (cause) {
        erreurs.push(`${fichier.name} : ${cause instanceof Error ? cause.message : "envoi impossible"}`);
      }
    }
    setEchecs(erreurs);
    setEnCours(false);
    onEnvoi(false);
    champ.value = "";
  }

  function retirer(chemin: string) {
    setPhotos((liste) => liste.filter((x) => x !== chemin));
    // Une photo déjà enregistrée n'est effacée qu'à l'enregistrement du produit.
    if (!initiales.includes(chemin)) void clientNavigateur().storage.from(COMPARTIMENT).remove([chemin]);
  }

  const avancer = (i: number) =>
    setPhotos((liste) => liste.map((x, j) => (j === i - 1 ? liste[i] : j === i ? liste[i - 1] : x)));

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Photos</legend>
      <p className="mb-3 text-sm text-encre-douce">
        La première est la photo principale. {MAX_PHOTOS} au maximum, au format vertical de préférence. Elles sont réduites automatiquement.
      </p>
      <ul className="flex flex-wrap gap-3">
        {photos.map((chemin, i) => (
          <li key={chemin} className="relative h-40 w-32 overflow-hidden bg-noir text-ivoire">
            <input type="hidden" name="photos" value={chemin} />
            <PhotoProduit chemin={chemin} alt={`Photo ${i + 1}`} sizes="8rem" />
            <button type="button" onClick={() => retirer(chemin)} aria-label={`Retirer la photo ${i + 1}`} className="absolute right-0 top-0 grid size-11 place-items-center bg-noir/80 hover:bg-noir"><X size={18} aria-hidden /></button>
            {i > 0 && <button type="button" onClick={() => avancer(i)} aria-label={`Avancer la photo ${i + 1}`} className="absolute left-0 top-0 grid size-11 place-items-center bg-noir/80 hover:bg-noir"><ArrowLeft size={18} aria-hidden /></button>}
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li>
            <label className="grid h-40 w-32 place-content-center justify-items-center gap-2 border border-dashed border-noir/50 px-2 text-center text-sm focus-within:outline-2 focus-within:outline-or-sombre hover:border-noir">
              <ImagePlus aria-hidden />
              {enCours ? "Envoi en cours" : "Ajouter des photos"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={enCours} onChange={ajouter} className="sr-only" />
            </label>
          </li>
        )}
      </ul>
      {[...echecs, ...(erreur ? [erreur] : [])].map((t) => <p key={t} role="alert" className="mt-2 text-sm font-medium text-[#9c2f24]">{t}</p>)}
    </fieldset>
  );
}
