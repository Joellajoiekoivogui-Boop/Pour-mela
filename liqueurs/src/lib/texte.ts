/** Minuscules sans accents, ligatures ni apostrophes : sert à la recherche et aux slugs. */
export function normaliser(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/['’]/g, " ");
}

export function creerSlug(texte: string): string {
  return normaliser(texte)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const formats = new Map<string, Intl.NumberFormat>();

export function formaterPrix(prix: number | null, devise: string): string {
  if (prix === null) return "Prix sur demande";
  let format = formats.get(devise);
  if (!format) {
    // « code » : « 350 000 GNF », sans ambiguïté entre devises.
    format = new Intl.NumberFormat("fr-FR", { style: "currency", currency: devise, currencyDisplay: "code" });
    formats.set(devise, format);
  }
  return format.format(prix);
}

export function formaterNombre(n: number): string {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(n);
}

/** Paragraphes séparés par une ligne vide. */
export function paragraphes(texte: string): string[] {
  return texte.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/** Lien WhatsApp ; null si le numéro n'est pas au format international. */
export function lienWhatsApp(numero: string, message?: string): string | null {
  const chiffres = numero.replace(/\D/g, "").replace(/^00/, "");
  if (chiffres.length < 8 || chiffres.length > 15 || chiffres.startsWith("0")) return null;
  return `https://wa.me/${chiffres}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function lienTelephone(numero: string): string | null {
  const propre = numero.replace(/[^\d+]/g, "");
  return propre.replace("+", "").length >= 6 ? `tel:${propre}` : null;
}
