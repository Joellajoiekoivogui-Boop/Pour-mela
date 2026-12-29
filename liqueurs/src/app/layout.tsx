import type { Metadata, Viewport } from "next";
import "@fontsource/marcellus/latin-400.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./globals.css";
import { getParametres } from "@/lib/donnees";
import { scriptAge } from "@/lib/age";
import { urlSite } from "@/lib/site";

/** Les pages publiques se régénèrent au plus toutes les 5 minutes, et à chaque modification dans l'administration. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { nom, slogan } = await getParametres();
  return {
    metadataBase: new URL(urlSite),
    title: { default: `${nom} : catalogue de liqueurs`, template: `%s | ${nom}` },
    description: `${slogan} Consultez les fiches, les arômes et les prix indicatifs. Réservé aux personnes majeures.`.trim(),
    openGraph: { type: "website", locale: "fr_FR", siteName: nom },
    twitter: { card: "summary_large_image" },
    other: { rating: "adult" },
  };
}

export const viewport: Viewport = { themeColor: "#0b0a09", colorScheme: "dark" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { age_minimum } = await getParametres();
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptAge(age_minimum) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
