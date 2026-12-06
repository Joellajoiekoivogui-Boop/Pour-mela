import { Archive, ArchiveRestore, ArrowLeft, MapPin, Pencil, Phone, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ContactForm } from '../components/contacts/ContactForm'
import { DebtSummaryCards } from '../components/dashboard/DebtSummaryCards'
import { DebtList } from '../components/debts/DebtList'
import { PaymentHistory } from '../components/payments/PaymentHistory'
import { NotFound } from '../components/ui/NotFound'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { useContact, useDebtRows, useFolder, usePayments, useReversals } from '../hooks/useData'
import { updateContact } from '../services/repository'
import { CONTACT_TYPE_LABELS, fmtDate } from '../utils/labels'

export default function ContactDetails() {
  const { id } = useParams()
  const contact = useContact(id)
  const folder = useFolder(contact?.folder_id)
  const rows = (useDebtRows() ?? []).filter((r) => r.debt.contact_id === id)
  const debtIds = new Set(rows.map((r) => r.debt.id))
  const payments = (usePayments() ?? []).filter((p) => debtIds.has(p.debt_id))
  const reversals = useReversals() ?? []
  const [editing, setEditing] = useState(false)

  if (contact === undefined) return <p className="text-slate-500">Chargement…</p>
  if (contact === null) return <NotFound />

  return (
    <>
      <Link to="/contacts" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-nuit"><ArrowLeft size={16} /> Contacts</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-nuit">{contact.full_name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
            <span>{CONTACT_TYPE_LABELS[contact.contact_type]}</span>
            {folder && <Link to={`/dossiers/${folder.id}`} className="text-primaire hover:underline">{folder.name}</Link>}
            {contact.phone && <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 hover:text-nuit"><Phone size={14} /> {contact.phone}</a>}
            {contact.address && <span className="inline-flex items-center gap-1"><MapPin size={14} /> {contact.address}</span>}
            <span>Depuis le {fmtDate(contact.created_at)}</span>
          </p>
          {contact.notes && <p className="mt-2 max-w-xl text-sm text-slate-600">{contact.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={16} /> Modifier</Button>
          <Button variant="secondary" onClick={() => updateContact(contact.id, { is_archived: !contact.is_archived })}>
            {contact.is_archived ? <><ArchiveRestore size={16} /> Réactiver</> : <><Archive size={16} /> Archiver</>}
          </Button>
          {!contact.is_archived && (
            <Link to={`/dettes/nouvelle?contact=${contact.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primaire px-4 text-sm font-semibold text-white"><Plus size={18} /> Nouvelle dette</Link>
          )}
        </div>
      </div>

      <DebtSummaryCards rows={rows} />

      <h2 className="mt-8 mb-3 text-lg font-semibold text-nuit">Dettes ({rows.length})</h2>
      {rows.length ? <DebtList rows={rows} showContact={false} /> : <p className="text-sm text-slate-500">Aucune dette enregistrée.</p>}

      <h2 className="mt-8 mb-3 text-lg font-semibold text-nuit">Remboursements</h2>
      <Card className="p-0"><PaymentHistory payments={payments} reversals={reversals} rows={rows} /></Card>

      <Modal open={editing} title="Modifier le contact" onClose={() => setEditing(false)}>
        <ContactForm contact={contact} onDone={() => setEditing(false)} />
      </Modal>
    </>
  )
}
