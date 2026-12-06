import { useState, type FormEvent } from 'react'
import { Button } from './Button'
import { Field, FormError, Textarea } from './Field'

/** Demande un motif obligatoire avant une opération de correction (annulation traçable). */
export function ReasonForm({ intro, confirmLabel, onConfirm, onCancel }: { intro: string; confirmLabel: string; onConfirm: (reason: string) => Promise<void>; onCancel: () => void }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onConfirm(reason)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-600">{intro}</p>
      <Field label="Motif (obligatoire)">{(id) => <Textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} required autoFocus />}</Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>Retour</Button>
        <Button type="submit" variant="danger" disabled={busy}>{confirmLabel}</Button>
      </div>
    </form>
  )
}
