import { useState, type FormEvent } from 'react'
import { addPayment } from '../../services/repository'
import { PAYMENT_METHODS, type PaymentMethod } from '../../types'
import { formatGNF, validatePaymentAmount } from '../../utils/finance'
import { PAYMENT_METHOD_LABELS } from '../../utils/labels'
import { AmountInput } from '../ui/AmountInput'
import { Button } from '../ui/Button'
import { Field, FormError, Input, Select, Textarea } from '../ui/Field'

export function PaymentForm({ debtId, remaining, onDone }: { debtId: string; remaining: number; onDone: () => void }) {
  const [amount, setAmount] = useState<number | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('especes')
  const [reference, setReference] = useState('')
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const after = amount !== null ? remaining - amount : null

  async function submit(e: FormEvent) {
    e.preventDefault()
    const msg = amount === null ? 'Indiquez le montant versé.' : validatePaymentAmount(amount, remaining)
    if (msg) return setError(msg)
    setBusy(true)
    setError(null)
    try {
      await addPayment({ debt_id: debtId, amount: amount!, payment_method: method, reference, comment })
      onDone()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="rounded-lg bg-fond px-3 py-2 text-sm">Solde restant : <strong>{formatGNF(remaining)}</strong></p>
      <Field label="Montant versé" hint={after !== null && after >= 0 ? `Solde après ce paiement : ${formatGNF(after)}` : undefined}>
        {(id) => <AmountInput id={id} value={amount} onValue={setAmount} required autoFocus />}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" className="min-h-9 text-xs" onClick={() => setAmount(remaining)}>Solder ({formatGNF(remaining)})</Button>
      </div>
      <Field label="Mode de paiement">
        {(id) => (
          <Select id={id} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Référence (facultatif)" hint="Ex. numéro de transaction Orange Money">{(id) => <Input id={id} value={reference} onChange={(e) => setReference(e.target.value)} />}</Field>
      <Field label="Commentaire (facultatif)">{(id) => <Textarea id={id} value={comment} onChange={(e) => setComment(e.target.value)} />}</Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>Annuler</Button>
        <Button type="submit" variant="success" disabled={busy}>Enregistrer le paiement</Button>
      </div>
    </form>
  )
}
