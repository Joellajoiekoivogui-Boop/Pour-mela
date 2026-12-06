import { AlertTriangle, CheckCircle2, HandCoins, Wallet } from 'lucide-react'
import type { DebtRow } from '../../services/repository'
import { formatGNF } from '../../utils/finance'
import { computeTotals } from '../../utils/stats'
import { StatCard } from '../ui/StatCard'

/** Résumé financier d'un ensemble de dettes (dossier, contact…). */
export function DebtSummaryCards({ rows }: { rows: DebtRow[] }) {
  const t = computeTotals(rows)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Total des dettes" value={formatGNF(t.credited)} icon={Wallet} />
      <StatCard label="Total remboursé" value={formatGNF(t.collected)} icon={HandCoins} tone="emeraude" />
      <StatCard label="Solde restant" value={formatGNF(t.outstanding)} icon={CheckCircle2} tone="nuit" />
      <StatCard label="Dettes en retard" value={String(t.late)} icon={AlertTriangle} tone="alerte" />
    </div>
  )
}
