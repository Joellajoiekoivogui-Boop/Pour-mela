const domaine = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** Adresse publique du site, sans barre finale. */
export const urlSite = (process.env.NEXT_PUBLIC_SITE_URL || (domaine ? `https://${domaine}` : "http://localhost:3000")).replace(/\/$/, "");
