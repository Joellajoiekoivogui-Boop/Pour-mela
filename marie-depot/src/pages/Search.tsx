import { Link, useSearchParams } from 'react-router'
import { ContactList } from '../components/contacts/ContactList'
import { DebtList } from '../components/debts/DebtList'
import { PageHeader } from '../components/ui/PageHeader'
import { useContacts, useDebtRows, useFolders, usePayments } from '../hooks/useData'
import { formatGNF, parseGNF } from '../utils/finance'
import { fmtDateTime } from '../utils/labels'
import { matchesText } from '../utils/search'

/** Recherche globale (module 7) : contacts, dettes, dossiers, opérations par date ou montant. */
export default function Search() {
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const amount = parseGNF(q)
  const isDate = /^\d{4}-\d{2}-\d{2}$/.test(q)
  const rows = useDebtRows() ?? []
  const contacts = (useContacts() ?? []).filter((c) => matchesText(q, c.full_name, c.phone))
  const folders = (useFolders() ?? []).filter((f) => matchesText(q, f.name, f.description))
  const debts = rows.filter(
    (r) =>
      matchesText(q, r.debt.reference, r.debt.description) ||
      (amount !== null && (r.debt.total_amount === amount || r.summary.remaining === amount)) ||
      (isDate && r.debt.created_at.startsWith(q)),
  )
  const payments = (usePayments() ?? []).filter((p) => (amount !== null && p.amount === amount) || (isDate && p.paid_at.startsWith(q)) || (p.reference && matchesText(q, p.reference)))
  const rowById = new Map(rows.map((r) => [r.debt.id, r]))
  const none = !contacts.length && !folders.length && !debts.length && !payments.length

  return (
    <>
      <PageHeader title="Recherche" subtitle={`Résultats pour « ${q} »`} />
      {none && <p className="text-sm text-slate-500">Aucun résultat. Astuce : cherchez un nom, un numéro, une référence (MD-…), un montant ou une date au format 2026-12-06.</p>}
      {folders.length > 0 && (
        <Section title={`Dossiers (${folders.length})`}>
          <ul className="flex flex-wrap gap-2">{folders.map((f) => <li key={f.id}><Link to={`/dossiers/${f.id}`} className="inline-block rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium hover:border-primaire">{f.name}</Link></li>)}</ul>
        </Section>
      )}
      {contacts.length > 0 && <Section title={`Contacts (${contacts.length})`}><ContactList contacts={contacts} rows={rows} /></Section>}
      {debts.length > 0 && <Section title={`Dettes (${debts.length})`}><DebtList rows={debts} /></Section>}
      {payments.length > 0 && (
        <Section title={`Paiements (${payments.length})`}>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {payments.map((p) => (
              <li key={p.id}><Link to={`/dettes/${p.debt_id}`} className="flex justify-between gap-2 px-4 py-3 text-sm hover:bg-slate-50"><span>{rowById.get(p.debt_id)?.contact?.full_name ?? '—'} · {fmtDateTime(p.paid_at)}</span><strong className="tabular-nums">{formatGNF(p.amount)}</strong></Link></li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mb-6"><h2 className="mb-2 font-semibold text-nuit">{title}</h2>{children}</section>
}
