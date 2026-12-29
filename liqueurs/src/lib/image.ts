"use client";

const COTE_MAX = 1600;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/**
 * Réduit une photo avant l'envoi : une photo de téléphone de plusieurs Mo descend
 * à quelques centaines de Ko, ce qui compte sur une connexion lente.
 */
export async function preparerPhoto(fichier: File): Promise<{ blob: Blob; extension: string }> {
  if (!TYPES.includes(fichier.type)) throw new Error("format non accepté (JPEG, PNG, WebP ou AVIF)");
  const image = await createImageBitmap(fichier).catch(() => { throw new Error("fichier illisible"); });
  const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
  const toile = document.createElement("canvas");
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  toile.getContext("2d")!.drawImage(image, 0, 0, toile.width, toile.height);
  image.close();
  const encoder = (type: string) => new Promise<Blob | null>((r) => toile.toBlob(r, type, 0.86));
  let blob = await encoder("image/webp");
  // Un navigateur qui ne sait pas écrire du WebP renvoie du PNG, bien trop lourd : JPEG alors.
  if (blob?.type !== "image/webp") blob = await encoder("image/jpeg");
  if (!blob) throw new Error("conversion impossible");
  return { blob, extension: blob.type === "image/webp" ? "webp" : "jpg" };
}
