import { FileText, MessageCircle, Receipt, Share2 } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'

const DOCS = [
  { icon: FileText, title: 'Relevé d’un client', text: 'Dettes, articles, remboursements, total payé et solde.' },
  { icon: FileText, title: 'Historique d’une dette', text: 'Toutes les opérations d’une dette, corrections comprises.' },
  { icon: FileText, title: 'Situation d’un dossier', text: 'Synthèse financière d’un dossier.' },
  { icon: Receipt, title: 'Reçu de remboursement', text: 'Numéro de reçu, montant reçu, solde restant.' },
  { icon: MessageCircle, title: 'Partage WhatsApp et SMS', text: 'Message préparé avec le montant dû et l’échéance.' },
  { icon: Share2, title: 'Lien sécurisé', text: 'Lecture seule, expiration et révocation.' },
]

/** Module 8 et 9 : prévus en phase 6 du plan de développement. */
export default function Reports() {
  return (
    <>
      <PageHeader title="Rapports" subtitle="Génération PDF et partage : prévus pour la phase 6." />
      <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Cette page n’est pas encore fonctionnelle. Les documents ci-dessous seront générés avec jsPDF à partir des données déjà enregistrées.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DOCS.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <Card className="h-full opacity-80">
              <Icon size={22} className="text-primaire" aria-hidden />
              <p className="mt-2 font-semibold text-nuit">{title}</p>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
              <p className="mt-3 text-xs font-semibold text-slate-400">Bientôt disponible</p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}
