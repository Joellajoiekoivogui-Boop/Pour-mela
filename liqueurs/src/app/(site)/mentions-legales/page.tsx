import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";
import { getParametres } from "@/lib/donnees";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };

export default async function MentionsLegales() {
  const p = await getParametres();
  const lignes: [string, string][] = [
    ["Raison sociale", p.raison_sociale],
    ["Immatriculation", p.immatriculation],
    ["Responsable de la publication", p.responsable],
    ["Adresse", p.adresse],
    ["Téléphone", p.telephone],
    ["E-mail", p.email],
    ["Autorisation ou licence de vente d’alcool", p.licence],
    ["Hébergeur du site", p.hebergeur],
  ];
  return (
    <PageLegale titre="Mentions légales">
      <h2>Éditeur du site</h2>
      <dl className="border-t border-ivoire/15">
        {lignes.map(([titre, valeur]) => (
          <div key={titre} className="border-b border-ivoire/15 py-4">
            <dt className="text-base text-cendre">{titre}</dt>
            <dd className="whitespace-pre-line wrap-anywhere">{valeur || <span className="text-cendre">À compléter</span>}</dd>
          </div>
        ))}
      </dl>
      <h2>Protection des mineurs</h2>
      <p>Ce site présente des boissons alcoolisées. Son catalogue est réservé aux personnes âgées d’au moins {p.age_minimum} ans. La vente d’alcool aux mineurs est refusée.</p>
      <h2>Consommation responsable</h2>
      <p>L’abus d’alcool est dangereux pour la santé, à consommer avec modération. L’alcool est déconseillé aux femmes enceintes et incompatible avec la conduite.</p>
      <h2>Prix et disponibilité</h2>
      <p>Les prix affichés sont indicatifs. Ce site est un catalogue : il ne permet ni commande ni paiement en ligne. Le prix définitif et la disponibilité sont confirmés lors de l’échange avec nos équipes.</p>
      <h2>Propriété intellectuelle</h2>
      <p>Les textes et les visuels de ce site ne peuvent être reproduits sans autorisation écrite de l’éditeur.</p>
    </PageLegale>
  );
}
