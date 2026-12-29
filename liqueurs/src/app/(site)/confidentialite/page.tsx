import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";
import { DUREE_COOKIE_AGE } from "@/lib/age";
import { getParametres } from "@/lib/donnees";

export const metadata: Metadata = { title: "Confidentialité", alternates: { canonical: "/confidentialite" } };

export default async function Confidentialite() {
  const p = await getParametres();
  return (
    <PageLegale titre="Confidentialité">
      <h2>Vérification d’âge</h2>
      <p>La date de naissance saisie à l’entrée du site est comparée sur votre appareil. Elle n’est ni envoyée, ni enregistrée. Si vous avez l’âge requis, un cookie retient cette réponse pendant {DUREE_COOKIE_AGE / 86400} jours, sans votre date de naissance.</p>
      <h2>Formulaire de contact</h2>
      <p>Votre nom, vos coordonnées et votre message sont enregistrés pour vous répondre. Seuls les administrateurs du site y ont accès. Ils ne sont ni vendus, ni utilisés à des fins publicitaires, et sont supprimés sur simple demande.</p>
      <h2>Cookies</h2>
      <p>Le site n’utilise ni cookie publicitaire, ni outil de mesure d’audience. Hormis le cookie de vérification d’âge, seuls les administrateurs connectés reçoivent un cookie de session.</p>
      <h2>Vos demandes</h2>
      <p>
        Pour consulter, corriger ou supprimer vos données,{" "}
        {p.email ? <>écrivez à <a className="lien" href={`mailto:${p.email}`}>{p.email}</a>.</> : "contactez-nous aux coordonnées indiquées dans les mentions légales."}
      </p>
    </PageLegale>
  );
}
