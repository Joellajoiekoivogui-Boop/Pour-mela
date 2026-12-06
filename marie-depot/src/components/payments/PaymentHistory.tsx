import { Link } from 'react-router'
import type { DebtRow } from '../../services/repository'
import type { DebtEvent, Payment } from '../../types'
import { cn } from '../../utils/cn'
import { formatGNF } from '../../utils/finance'
import { fmtDateTime, PAYMENT_METHOD_LABELS } from '../../utils/labels'

/** Historique des paiements ; un paiement annulé reste visible, barré, avec son motif. */
export function PaymentHistory({
  payments,
  reversals,
  rows,
  onReverse,
}: {
  payments: Payment[]
  reversals: DebtEvent[]
  rows?: DebtRow[]
  onReverse?: (p: Payment) => void
}) {
  const reversedBy = new Map(reversals.filter((e) => e.event_type === 'payment_reversed').map((e) => [e.related_event_id, e]))
  const rowById = new Map(rows?.map((r) => [r.debt.id, r]))
  if (payments.length === 0) return <p className="p-6 text-center text-sm text-slate-500">Aucun remboursement enregistré.</p>
  return (
    <ul className="divide-y divide-slate-100">
      {payments.map((p) => {
        const rev = reversedBy.get(p.id)
        const row = rowById.get(p.debt_id)
        return (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className={cn('font-medium text-nuit', rev && 'text-slate-400 line-through')}>
                {p.kind === 'acompte' ? 'Acompte initial' : 'Remboursement'} · {PAYMENT_METHOD_LABELS[p.payment_method]}
                {row && (
                  <>
                    {' · '}
                    <Link to={`/dettes/${p.debt_id}`} className="text-primaire hover:underline">{row.contact?.full_name ? `${row.contact.full_name} — ` : ''}{row.debt.reference}</Link>
                  </>
                )}
              </p>
              <p className="text-xs text-slate-500">
                {fmtDateTime(p.paid_at)}
                {p.reference && ` · Réf. ${p.reference}`}
                {p.comment && p.kind !== 'acompte' && ` · ${p.comment}`}
              </p>
              {rev && <p className="text-xs text-alerte">{rev.description} ({fmtDateTime(rev.created_at)})</p>}
            </div>
            <div className="flex items-center gap-3">
              <span className={cn('font-bold tabular-nums', rev ? 'text-slate-400 line-through' : 'text-emerald-600')}>+{formatGNF(p.amount)}</span>
              {onReverse && !rev && (
                <button type="button" onClick={() => onReverse(p)} className="rounded-lg px-2 py-1 text-xs font-semibold text-alerte hover:bg-red-50">Annuler</button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
