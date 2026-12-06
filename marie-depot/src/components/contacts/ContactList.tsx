import { Phone } from 'lucide-react'
import { Link } from 'react-router'
import type { DebtRow } from '../../services/repository'
import type { Contact } from '../../types'
import { formatGNF } from '../../utils/finance'
import { CONTACT_TYPE_LABELS } from '../../utils/labels'

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
}

export function ContactList({ contacts, rows }: { contacts: Contact[]; rows: DebtRow[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {contacts.map((c) => {
        const mine = rows.filter((r) => r.debt.contact_id === c.id && r.summary.status !== 'annulee')
        const remaining = mine.reduce((s, r) => s + r.summary.remaining, 0)
        const late = mine.some((r) => r.summary.status === 'en_retard')
        return (
          <li key={c.id}>
            <Link to={`/contacts/${c.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm hover:border-primaire">
              <div className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-50 font-bold text-primaire">{initials(c.full_name)}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-nuit">{c.full_name}{c.is_archived && <span className="ml-1 text-xs font-normal text-slate-400">(archivé)</span>}</p>
                <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                  {c.phone && <><Phone size={12} aria-hidden /> {c.phone} · </>}{CONTACT_TYPE_LABELS[c.contact_type]}
                </p>
              </div>
              <div className="text-right">
                <p className={`text-sm font-bold tabular-nums ${late ? 'text-alerte' : 'text-nuit'}`}>{formatGNF(remaining)}</p>
                <p className="text-[11px] text-slate-400">{late ? 'en retard' : 'restant'}</p>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
