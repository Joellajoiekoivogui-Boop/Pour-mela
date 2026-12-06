import { useMemo, useState } from 'react'
import { FolderBars, MonthlyChart, StatusPie } from '../components/dashboard/Charts'
import { Card } from '../components/ui/Card'
import { Select } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { useDebtRows, useFolders, usePayments, useReversals } from '../hooks/useData'
import { effectivePayments, formatGNF } from '../utils/finance'
import { PAYMENT_METHOD_LABELS } from '../utils/labels'
import { computeTotals, countByStatus, monthlySeries, outstandingByFolder } from '../utils/stats'

export default function Statistics() {
  const rows = useDebtRows() ?? []
  const folders = useFolders() ?? []
  const payments = usePayments() ?? []
  const reversals = useReversals() ?? []
  const [months, setMonths] = useState(12)
  const today = useMemo(() => new Date(), [])
  const totals = computeTotals(rows)
  const rate = totals.credited ? Math.round((totals.collected * 100) / totals.credited) : 0
  const byFolder = outstandingByFolder(rows)
  const byMethod = new Map<string, number>()
  for (const p of effectivePayments(payments, reversals)) byMethod.set(p.payment_method, (byMethod.get(p.payment_method) ?? 0) + p.amount)

  return (
    <>
      <PageHeader
        title="Statistiques"
        subtitle={`Taux de recouvrement : ${rate} % (${formatGNF(totals.collected)} encaissés sur ${formatGNF(totals.credited)} accordés)`}
        actions={
          <Select value={months} onChange={(e) => setMonths(Number(e.target.value))} aria-label="Période" className="w-44">
            <option value={3}>3 derniers mois</option>
            <option value={6}>6 derniers mois</option>
            <option value={12}>12 derniers mois</option>
          </Select>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <h2 className="mb-2 font-semibold text-nuit">Évolution des dettes et des remboursements</h2>
          <MonthlyChart data={monthlySeries(rows, payments, reversals, today, months)} />
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold text-nuit">Répartition par statut</h2>
          <StatusPie counts={countByStatus(rows)} />
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold text-nuit">Reste à récupérer par dossier</h2>
          <FolderBars data={folders.map((f) => ({ name: f.name, value: byFolder.get(f.id) ?? 0, color: f.color }))} />
        </Card>
        <Card className="lg:col-span-2">
          <h2 className="mb-3 font-semibold text-nuit">Encaissements par mode de paiement</h2>
          {byMethod.size === 0 ? <p className="text-sm text-slate-500">Aucun encaissement.</p> : (
            <ul className="grid gap-2 sm:grid-cols-3">
              {[...byMethod].sort((a, b) => b[1] - a[1]).map(([m, v]) => (
                <li key={m} className="rounded-lg bg-fond p-3">
                  <p className="text-xs text-slate-500">{PAYMENT_METHOD_LABELS[m as keyof typeof PAYMENT_METHOD_LABELS]}</p>
                  <p className="font-bold text-nuit tabular-nums">{formatGNF(v)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
