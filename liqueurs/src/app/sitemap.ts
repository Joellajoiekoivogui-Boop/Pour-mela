import type { MetadataRoute } from "next";
import { getProduits } from "@/lib/donnees";
import { urlSite } from "@/lib/site";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/catalogue", "/maison", "/contact", "/mentions-legales", "/confidentialite"];
  return [...pages, ...(await getProduits()).map((p) => `/catalogue/${p.slug}`)].map((chemin) => ({ url: urlSite + chemin }));
}
