import Image from "next/image";
import { urlPhoto } from "@/lib/photos";
import { Bouteille } from "./Bouteille";

/** Photo en plein cadre dans un parent « relative » ; silhouette si le produit n'en a pas. */
export function PhotoProduit({ chemin, alt, sizes, prioritaire, className = "" }: {
  chemin: string | undefined;
  alt: string;
  sizes: string;
  prioritaire?: boolean;
  className?: string;
}) {
  if (!chemin) {
    return (
      <span role={alt ? "img" : undefined} aria-label={alt ? `${alt} (photo à venir)` : undefined} className="absolute inset-0 grid place-items-center bg-fusain">
        <Bouteille className="h-1/2 text-or/60" />
      </span>
    );
  }
  return (
    <Image src={urlPhoto(chemin)} alt={alt} fill sizes={sizes} preload={prioritaire} className={`object-cover ${className}`} />
  );
}
