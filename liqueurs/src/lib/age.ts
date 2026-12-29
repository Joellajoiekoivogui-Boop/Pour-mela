export const COOKIE_AGE = "age_verifie";
export const DUREE_COOKIE_AGE = 60 * 60 * 24 * 30;

/** Âge révolu à la date donnée ; null si la date de naissance n'existe pas. */
export function calculerAge(jour: number, mois: number, annee: number, aujourdhui: Date): number | null {
  if (![jour, mois, annee].every(Number.isInteger) || annee < 1900) return null;
  const naissance = new Date(annee, mois - 1, jour);
  if (naissance.getFullYear() !== annee || naissance.getMonth() !== mois - 1 || naissance.getDate() !== jour) return null;
  if (naissance > aujourdhui) return null;
  const anniversairePasse =
    aujourdhui.getMonth() > mois - 1 || (aujourdhui.getMonth() === mois - 1 && aujourdhui.getDate() >= jour);
  return aujourdhui.getFullYear() - annee - (anniversairePasse ? 0 : 1);
}

/**
 * Script exécuté avant l'affichage : le contenu réservé aux majeurs reste masqué
 * par défaut (voir globals.css) et n'est révélé que si l'âge a déjà été vérifié.
 */
export function scriptAge(ageMinimum: number): string {
  return `(function(){var m=document.cookie.match(/(?:^|; )${COOKIE_AGE}=(\\d+)/);if(m&&+m[1]>=${Number(ageMinimum)})document.documentElement.dataset.majeur="oui"})()`;
}
