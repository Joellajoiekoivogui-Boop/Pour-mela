import { AlertTriangle, CalendarClock, CheckCircle2, CloudUpload, FolderOpen, HandCoins, Plus, ReceiptText, Users, Wallet } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { FolderBars, MonthlyChart, StatusPie } from '../components/dashboard/Charts'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useContacts, useDebtRows, useFolders, usePayments, usePendingSync, useRecentEvents, useReversals } from '../hooks/useData'
import { formatGNF } from '../utils/finance'
import { fmtDate, fmtDateTime } from '../utils/labels'
import { computeTotals, countByStatus, monthlySeries, outstandingByFolder, upcomingDue } from '../utils/stats'
import { cn } from '../utils/cn'

export default function Dashboard() {
  const folders = useFolders() ?? []
  const contacts = useContacts() ?? []
  const rows = useDebtRows() ?? []
  const payments = usePayments() ?? []
  const reversals = useReversals() ?? []
  const events = useRecentEvents(8) ?? []
  const pending = usePendingSync() ?? 0

  const today = useMemo(() => new Date(), [])
  const totals = computeTotals(rows)
  const series = monthlySeries(rows, payments, reversals, today)
  const byFolder = outstandingByFolder(rows)
  const folderData = folders.map((f) => ({ name: f.name, value: byFolder.get(f.id) ?? 0, color: f.color }))
  const late = rows.filter((r) => r.summary.status === 'en_retard')
  const soon = upcomingDue(rows, today)
  const debtById = new Map(rows.map((r) => [r.debt.id, r]))

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle="Vue d’ensemble de vos crédits et remboursements"
        actions={
          <>
            <Link to="/dettes/nouvelle" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primaire px-4 text-sm font-semibold text-white hover:bg-blue-700">
              <Plus size={18} /> Nouvelle dette
            </Link>
          </>
        }
      />

      <section aria-label="Indicateurs" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Dossiers" value={String(folders.length)} icon={FolderOpen} tone="nuit" />
        <StatCard label="Contacts" value={String(contacts.length)} icon={Users} tone="nuit" />
        <StatCard label="Dettes" value={String(totals.debts)} icon={ReceiptText} tone="nuit" />
        <StatCard label="Crédits accordés" value={formatGNF(totals.credited)} icon={Wallet} />
        <StatCard label="Total encaissé" value={formatGNF(totals.collected)} icon={HandCoins} tone="emeraude" />
        <StatCard label="Reste à récupérer" value={formatGNF(totals.outstanding)} icon={Wallet} tone="orange" />
        <StatCard label="Dettes en retard" value={String(totals.late)} icon={AlertTriangle} tone="alerte" />
        <StatCard label="Dettes soldées" value={String(totals.paid)} icon={CheckCircle2} tone="emeraude" />
      </section>

      <section aria-label="Alertes" className="mt-6 grid gap-3 md:grid-cols-3">
        <Alert icon={AlertTriangle} tone="red" title={`${late.length} dette(s) en retard`}>
          {late.slice(0, 3).map((r) => (
            <AlertLine key={r.debt.id} to={`/dettes/${r.debt.id}`} left={r.contact?.full_name ?? r.debt.reference} right={formatGNF(r.summary.remaining)} />
          ))}
        </Alert>
        <Alert icon={CalendarClock} tone="amber" title={`${soon.length} échéance(s) dans les 7 jours`}>
          {soon.slice(0, 3).map((r) => (
            <AlertLine key={r.debt.id} to={`/dettes/${r.debt.id}`} left={`${r.contact?.full_name ?? r.debt.reference} · ${fmtDate(r.debt.due_date)}`} right={formatGNF(r.summary.remaining)} />
          ))}
        </Alert>
        <Alert icon={CloudUpload} tone="blue" title={pending ? `${pending} opération(s) en attente de synchronisation` : 'Aucune opération en attente'}>
          <p className="text-xs text-slate-500">Les données sont enregistrées sur cet appareil d’abord, puis envoyées au serveur dès que la connexion le permet.</p>
        </Alert>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold text-nuit">Crédits et encaissements (6 mois)</h2>
          <MonthlyChart data={series} />
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold text-nuit">Dettes par statut</h2>
          <StatusPie counts={countByStatus(rows)} />
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold text-nuit">Reste à récupérer par dossier</h2>
          <FolderBars data={folderData} />
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold text-nuit">Activité récente</h2>
          {events.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">Aucune opération enregistrée.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {events.map((e) => {
                const r = debtById.get(e.debt_id)
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link to={`/dettes/${e.debt_id}`} className="block truncate font-medium text-nuit hover:underline">
                        {e.description}{r?.contact ? ` — ${r.contact.full_name}` : ''}
                      </Link>
                      <p className="text-xs text-slate-500">{fmtDateTime(e.created_at)}</p>
                    </div>
                    {e.amount !== 0 && <span className={cn('shrink-0 font-semibold tabular-nums', e.amount < 0 ? 'text-alerte' : 'text-nuit')}>{formatGNF(e.amount)}</span>}
                    {r && e.event_type === 'debt_created' && <StatusBadge status={r.summary.status} />}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </section>
    </>
  )
}

function Alert({ icon: Icon, tone, title, children }: { icon: typeof AlertTriangle; tone: 'red' | 'amber' | 'blue'; title: string; children: React.ReactNode }) {
  const tones = { red: 'border-red-200 bg-red-50 text-red-700', amber: 'border-amber-200 bg-amber-50 text-amber-700', blue: 'border-blue-200 bg-blue-50 text-blue-700' }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className={cn('mb-2 inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold', tones[tone])}>
        <Icon size={14} aria-hidden /> {title}
      </p>
      <div className="space-y-1">{children}</div>
    </div>
  )
}

function AlertLine({ to, left, right }: { to: string; left: string; right: string }) {
  return (
    <Link to={to} className="flex justify-between gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50">
      <span className="truncate">{left}</span>
      <span className="shrink-0 font-semibold tabular-nums">{right}</span>
    </Link>
  )
}
