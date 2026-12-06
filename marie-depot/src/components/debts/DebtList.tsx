import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { DebtRow } from '../../services/repository'
import { formatGNF } from '../../utils/finance'
import { fmtDate } from '../../utils/labels'
import { ProgressBar } from '../ui/ProgressBar'
import { StatusBadge } from '../ui/StatusBadge'

/** Liste de dettes : cartes sur mobile, tableau sur grand écran. */
export function DebtList({ rows, showContact = true }: { rows: DebtRow[]; showContact?: boolean }) {
  return (
    <>
      <ul className="space-y-2 md:hidden">
        {rows.map((r) => (
          <li key={r.debt.id}>
            <Link to={`/dettes/${r.debt.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm active:bg-slate-50">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-nuit">{showContact ? r.contact?.full_name ?? '—' : r.debt.description || r.debt.reference}</p>
                  <p className="text-xs text-slate-500">{r.debt.reference} · {fmtDate(r.debt.created_at)}</p>
                </div>
                <StatusBadge status={r.summary.status} />
              </div>
              <div className="mt-3 flex items-end justify-between text-sm">
                <span className="text-slate-500">Reste</span>
                <span className="font-bold text-nuit tabular-nums">{formatGNF(r.summary.remaining)}</span>
              </div>
              <div className="mt-2"><ProgressBar percent={r.summary.percent} /></div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">Référence</th>
              {showContact && <th className="px-4 py-3 font-semibold">Contact</th>}
              <th className="px-4 py-3 font-semibold">Dossier</th>
              <th className="px-4 py-3 font-semibold">Échéance</th>
              <th className="px-4 py-3 text-right font-semibold">Montant</th>
              <th className="px-4 py-3 text-right font-semibold">Reste</th>
              <th className="px-4 py-3 font-semibold">Statut</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.debt.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/dettes/${r.debt.id}`} className="font-medium text-primaire hover:underline">{r.debt.reference}</Link>
                  <p className="text-xs text-slate-500">{fmtDate(r.debt.created_at)}</p>
                </td>
                {showContact && <td className="px-4 py-3">{r.contact?.full_name ?? '—'}</td>}
                <td className="px-4 py-3">{r.folder?.name ?? '—'}</td>
                <td className="px-4 py-3">{fmtDate(r.debt.due_date)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatGNF(r.summary.total)}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatGNF(r.summary.remaining)}</td>
                <td className="px-4 py-3"><StatusBadge status={r.summary.status} /></td>
                <td className="pr-3"><Link to={`/dettes/${r.debt.id}`} aria-label={`Ouvrir ${r.debt.reference}`}><ChevronRight size={18} className="text-slate-400" /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
