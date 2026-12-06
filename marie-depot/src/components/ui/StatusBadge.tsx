import type { DebtStatus } from '../../types'
import { cn } from '../../utils/cn'
import { STATUS_LABELS } from '../../utils/finance'

const styles: Record<DebtStatus, string> = {
  non_payee: 'bg-slate-100 text-slate-700',
  partielle: 'bg-blue-50 text-blue-700',
  payee: 'bg-emerald-50 text-emerald-700',
  en_retard: 'bg-red-50 text-red-700',
  annulee: 'bg-slate-200 text-slate-500 line-through',
}

export function StatusBadge({ status }: { status: DebtStatus }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', styles[status])}>
      {STATUS_LABELS[status]}
    </span>
  )
}
