import { Plus, ReceiptText } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { DebtList } from '../components/debts/DebtList'
import { EmptyState } from '../components/ui/EmptyState'
import { Input, Select } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { useDebtRows, useFolders } from '../hooks/useData'
import type { DebtStatus } from '../types'
import { formatGNF, parseGNF, STATUS_LABELS } from '../utils/finance'
import { computeTotals } from '../utils/stats'
import { matchesText } from '../utils/search'

export default function Debts() {
  const rows = useDebtRows()
  const folders = useFolders() ?? []
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true })
  }
  const q = get('q'), status = get('statut'), folder = get('dossier'), from = get('du'), to = get('au')
  const min = parseGNF(get('min')), max = parseGNF(get('max'))

  const list = (rows ?? []).filter((r) => {
    const day = r.debt.created_at.slice(0, 10)
    const qAmount = parseGNF(q)
    return (
      (!status || r.summary.status === status) &&
      (!folder || r.debt.folder_id === folder) &&
      (!from || day >= from) &&
      (!to || day <= to) &&
      (min === null || r.summary.total >= min) &&
      (max === null || r.summary.total <= max) &&
      (matchesText(q, r.debt.reference, r.debt.description, r.contact?.full_name, r.contact?.phone) ||
        (qAmount !== null && (r.summary.total === qAmount || r.summary.remaining === qAmount)))
    )
  })
  const totals = computeTotals(list)

  return (
    <>
      <PageHeader
        title="Dettes"
        subtitle={rows ? `${list.length} dette(s) · reste à récupérer ${formatGNF(totals.outstanding)}` : 'Chargement…'}
        actions={<Link to="/dettes/nouvelle" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primaire px-4 text-sm font-semibold text-white hover:bg-blue-700"><Plus size={18} /> Nouvelle dette</Link>}
      />
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrer par statut">
        {(['', 'non_payee', 'partielle', 'en_retard', 'payee', 'annulee'] as const).map((s) => (
          <button
            key={s || 'all'}
            role="tab"
            aria-selected={status === s}
            onClick={() => set('statut', s)}
            className={`min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium ${status === s ? 'border-primaire bg-primaire text-white' : 'border-slate-200 bg-white text-slate-600'}`}
          >
            {s ? STATUS_LABELS[s as DebtStatus] : 'Toutes'}
          </button>
        ))}
      </div>
      <details className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm" open={!!(q || folder || from || to || min || max)}>
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">Recherche et filtres</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Input type="search" placeholder="Référence, contact, montant…" value={q} onChange={(e) => set('q', e.target.value)} aria-label="Recherche" />
          <Select value={folder} onChange={(e) => set('dossier', e.target.value)} aria-label="Dossier">
            <option value="">Tous les dossiers</option>
            {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Input type="date" value={from} onChange={(e) => set('du', e.target.value)} aria-label="Créée à partir du" title="Créée à partir du" />
            <Input type="date" value={to} onChange={(e) => set('au', e.target.value)} aria-label="Créée jusqu’au" title="Créée jusqu’au" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input inputMode="numeric" placeholder="Montant min" value={get('min')} onChange={(e) => set('min', e.target.value)} aria-label="Montant minimum" />
            <Input inputMode="numeric" placeholder="Montant max" value={get('max')} onChange={(e) => set('max', e.target.value)} aria-label="Montant maximum" />
          </div>
        </div>
      </details>
      {rows && list.length === 0 ? (
        <EmptyState icon={ReceiptText} title="Aucune dette" text={rows.length ? 'Aucun résultat pour ces filtres.' : 'Enregistrez votre première dette pour commencer le suivi.'} />
      ) : (
        <DebtList rows={list} />
      )}
    </>
  )
}
