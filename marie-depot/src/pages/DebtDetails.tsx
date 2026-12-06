import { ArrowLeft, Ban, HandCoins, Pencil } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { PaymentForm } from '../components/payments/PaymentForm'
import { PaymentHistory } from '../components/payments/PaymentHistory'
import { NotFound } from '../components/ui/NotFound'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, FormError, Input, Textarea } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ReasonForm } from '../components/ui/ReasonForm'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useContact, useDebtDetails, useFolder } from '../hooks/useData'
import { cancelDebt, reversePayment, updateDebtInfo } from '../services/repository'
import type { Debt, Payment } from '../types'
import { formatGNF } from '../utils/finance'
import { fmtDate, fmtDateTime } from '../utils/labels'

export default function DebtDetails() {
  const { id } = useParams()
  const details = useDebtDetails(id)
  const contact = useContact(details?.debt.contact_id)
  const folder = useFolder(details?.debt.folder_id)
  const [paying, setPaying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [reversing, setReversing] = useState<Payment | null>(null)

  if (details === undefined) return <p className="text-slate-500">Chargement…</p>
  if (details === null) return <NotFound />
  const { debt, items, payments, events, summary } = details
  const cancelled = summary.status === 'annulee'

  return (
    <>
      <Link to="/dettes" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-nuit"><ArrowLeft size={16} /> Dettes</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-nuit">{debt.reference}</h1>
            <StatusBadge status={summary.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {contact && <Link to={`/contacts/${contact.id}`} className="font-medium text-primaire hover:underline">{contact.full_name}</Link>}
            {folder && <> · <Link to={`/dossiers/${folder.id}`} className="hover:underline">{folder.name}</Link></>}
            {' · '}créée le {fmtDate(debt.created_at)} · échéance {fmtDate(debt.due_date)}
          </p>
          {debt.description && <p className="mt-1 text-sm text-slate-700">{debt.description}</p>}
        </div>
        {!cancelled && (
          <div className="flex flex-wrap gap-2">
            {summary.remaining > 0 && <Button variant="success" onClick={() => setPaying(true)}><HandCoins size={18} /> Enregistrer un paiement</Button>}
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={16} /> Modifier</Button>
            <Button variant="ghost" className="text-alerte" onClick={() => setCancelling(true)}><Ban size={16} /> Annuler la dette</Button>
          </div>
        )}
      </div>

      {cancelled && (
        <p className="mb-4 rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-700">
          Dette annulée le {fmtDateTime(debt.cancelled_at!)} — motif : {debt.cancel_reason}
        </p>
      )}

      <Card className="mb-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Metric label="Montant total" value={formatGNF(summary.total)} />
          <Metric label="Total payé" value={formatGNF(summary.paid)} tone="text-emerald-600" />
          <Metric label="Solde restant" value={formatGNF(summary.remaining)} tone={summary.status === 'en_retard' ? 'text-alerte' : 'text-nuit'} />
          <Metric label="Payé" value={`${summary.percent} %`} />
        </div>
        <div className="mt-4"><ProgressBar percent={summary.percent} /></div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold text-nuit">Articles</h2>
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr><th className="px-4 py-2">Article</th><th className="px-4 py-2 text-right">Qté</th><th className="px-4 py-2 text-right">P.U.</th><th className="px-4 py-2 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((i) => (
                  <tr key={i.id}>
                    <td className="px-4 py-2">{i.description}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{i.quantity}</td>
                    <td className="px-4 py-2 text-right whitespace-nowrap tabular-nums">{formatGNF(i.unit_price)}</td>
                    <td className="px-4 py-2 text-right font-semibold whitespace-nowrap tabular-nums">{formatGNF(i.line_total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr className="bg-slate-50 font-bold"><td colSpan={3} className="px-4 py-2 text-right">Total</td><td className="px-4 py-2 text-right whitespace-nowrap tabular-nums">{formatGNF(debt.total_amount)}</td></tr></tfoot>
            </table>
          </Card>
          {debt.notes && <p className="mt-3 text-sm text-slate-600"><strong>Commentaire :</strong> {debt.notes}</p>}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-nuit">Paiements</h2>
          <Card className="p-0"><PaymentHistory payments={payments} reversals={events} onReverse={cancelled ? undefined : setReversing} /></Card>
        </section>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold text-nuit">Historique</h2>
        <Card>
          <ol className="relative space-y-3 border-l border-slate-200 pl-4">
            {[...events].reverse().map((e) => (
              <li key={e.id} className="text-sm">
                <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-white bg-primaire" aria-hidden />
                <p className="font-medium text-nuit">{e.description}{e.amount !== 0 && <span className="ml-2 text-slate-500 tabular-nums">{formatGNF(e.amount)}</span>}</p>
                <p className="text-xs text-slate-500">{fmtDateTime(e.created_at)}</p>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <Modal open={paying} title="Enregistrer un paiement" onClose={() => setPaying(false)}>
        <PaymentForm debtId={debt.id} remaining={summary.remaining} onDone={() => setPaying(false)} />
      </Modal>
      <Modal open={editing} title="Modifier la dette" onClose={() => setEditing(false)}>
        <DebtInfoForm debt={debt} onDone={() => setEditing(false)} />
      </Modal>
      <Modal open={cancelling} title="Annuler la dette" onClose={() => setCancelling(false)}>
        <ReasonForm
          intro="La dette restera visible dans l’historique avec le statut « Annulée ». Les paiements déjà enregistrés sont conservés."
          confirmLabel="Annuler la dette"
          onCancel={() => setCancelling(false)}
          onConfirm={async (r) => { await cancelDebt(debt.id, r); setCancelling(false) }}
        />
      </Modal>
      <Modal open={reversing !== null} title="Annuler un paiement" onClose={() => setReversing(null)}>
        {reversing && (
          <ReasonForm
            intro={`Le paiement de ${formatGNF(reversing.amount)} du ${fmtDateTime(reversing.paid_at)} sera neutralisé mais restera dans l’historique.`}
            confirmLabel="Annuler ce paiement"
            onCancel={() => setReversing(null)}
            onConfirm={async (r) => { await reversePayment(reversing.id, r); setReversing(null) }}
          />
        )}
      </Modal>
    </>
  )
}

function Metric({ label, value, tone = 'text-nuit' }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-lg font-bold tabular-nums ${tone}`}>{value}</p>
    </div>
  )
}

function DebtInfoForm({ debt, onDone }: { debt: Debt; onDone: () => void }) {
  const [description, setDescription] = useState(debt.description)
  const [dueDate, setDueDate] = useState(debt.due_date ?? '')
  const [notes, setNotes] = useState(debt.notes)
  const [error, setError] = useState<string | null>(null)
  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      await updateDebtInfo(debt.id, { description, due_date: dueDate || null, notes })
      onDone()
    } catch (err) {
      setError((err as Error).message)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-500">Les montants et les articles ne sont pas modifiables : pour corriger une erreur, annulez la dette avec un motif puis créez-en une nouvelle.</p>
      <Field label="Description">{(id) => <Input id={id} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <Field label="Date d’échéance">{(id) => <Input id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}</Field>
      <Field label="Commentaire">{(id) => <Textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>Retour</Button>
        <Button type="submit">Enregistrer</Button>
      </div>
    </form>
  )
}
