import { ArrowLeft, Plus, Trash2, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ContactForm } from '../components/contacts/ContactForm'
import { AmountInput } from '../components/ui/AmountInput'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, FormError, Input, Select, Textarea } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { useContacts, useFolders } from '../hooks/useData'
import { createDebt } from '../services/repository'
import { PAYMENT_METHODS, type PaymentMethod } from '../types'
import { formatGNF } from '../utils/finance'
import { PAYMENT_METHOD_LABELS } from '../utils/labels'

interface ItemDraft {
  key: number
  description: string
  quantity: number | null
  unit_price: number | null
}

let nextKey = 1
const emptyItem = (): ItemDraft => ({ key: nextKey++, description: '', quantity: 1, unit_price: null })

export default function DebtNew() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const folders = (useFolders() ?? []).filter((f) => !f.is_archived)
  const allContacts = useContacts() ?? []
  const preContact = allContacts.find((c) => c.id === params.get('contact'))

  const [folderId, setFolderId] = useState(params.get('dossier') ?? '')
  const [contactId, setContactId] = useState(params.get('contact') ?? '')
  const [items, setItems] = useState<ItemDraft[]>([emptyItem()])
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')
  const [downPayment, setDownPayment] = useState<number | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('especes')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [newContact, setNewContact] = useState(false)

  const effectiveFolder = folderId || preContact?.folder_id || folders[0]?.id || ''
  const contacts = allContacts.filter((c) => c.folder_id === effectiveFolder && !c.is_archived)
  const effectiveContact = contacts.some((c) => c.id === contactId) ? contactId : ''
  const lineTotal = (i: ItemDraft) => (i.quantity ?? 0) * (i.unit_price ?? 0)
  const total = items.reduce((s, i) => s + lineTotal(i), 0)
  const remaining = total - (downPayment ?? 0)

  const updateItem = (key: number, patch: Partial<ItemDraft>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!effectiveContact) return setError('Choisissez le contact concerné.')
    if (items.some((i) => i.quantity === null || i.unit_price === null)) return setError('Indiquez la quantité et le prix de chaque article.')
    setBusy(true)
    try {
      const debt = await createDebt({
        folder_id: effectiveFolder,
        contact_id: effectiveContact,
        description,
        due_date: dueDate || null,
        notes,
        items: items.map((i) => ({ description: i.description, quantity: i.quantity!, unit_price: i.unit_price! })),
        down_payment: downPayment ?? 0,
        down_payment_method: method,
      })
      navigate(`/dettes/${debt.id}`, { replace: true })
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  if (folders.length === 0) {
    return (
      <>
        <PageHeader title="Nouvelle dette" />
        <Card><p className="text-sm text-slate-600">Créez d’abord un dossier et un contact. <Link to="/dossiers" className="font-semibold text-primaire">Aller à Mes dossiers</Link></p></Card>
      </>
    )
  }

  return (
    <>
      <Link to="/dettes" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-nuit"><ArrowLeft size={16} /> Dettes</Link>
      <PageHeader title="Nouvelle dette" subtitle="La référence est attribuée automatiquement." />
      <form onSubmit={submit} className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Dossier">
                {(id) => (
                  <Select id={id} value={effectiveFolder} onChange={(e) => { setFolderId(e.target.value); setContactId('') }}>
                    {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="Contact">
                {(id) => (
                  <div className="flex gap-2">
                    <Select id={id} value={effectiveContact} onChange={(e) => setContactId(e.target.value)} required>
                      <option value="">— Choisir —</option>
                      {contacts.map((c) => <option key={c.id} value={c.id}>{c.full_name}{c.phone ? ` (${c.phone})` : ''}</option>)}
                    </Select>
                    <Button variant="secondary" className="px-3" onClick={() => setNewContact(true)} aria-label="Nouveau contact" title="Nouveau contact"><UserPlus size={18} /></Button>
                  </div>
                )}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Description (facultatif)">{(id) => <Input id={id} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex. Livraison du 6 décembre" />}</Field>
              <Field label="Date d’échéance (facultatif)">{(id) => <Input id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}</Field>
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-nuit">Articles ou prestations</h2>
            <ul className="space-y-3">
              {items.map((item, idx) => (
                <li key={item.key} className="grid grid-cols-12 items-end gap-2 rounded-lg bg-fond p-3">
                  <div className="col-span-12 sm:col-span-5">
                    <Field label={`Article ${idx + 1}`}>{(id) => <Input id={id} value={item.description} onChange={(e) => updateItem(item.key, { description: e.target.value })} placeholder="Ex. Sac de riz 50 kg" required />}</Field>
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Field label="Qté">{(id) => <Input id={id} inputMode="numeric" value={item.quantity ?? ''} onChange={(e) => updateItem(item.key, { quantity: /^\d+$/.test(e.target.value) ? Number(e.target.value) : null })} className="text-right" required />}</Field>
                  </div>
                  <div className="col-span-8 sm:col-span-4">
                    <Field label="Prix unitaire">{(id) => <AmountInput id={id} value={item.unit_price} onValue={(v) => updateItem(item.key, { unit_price: v })} required />}</Field>
                  </div>
                  <div className="col-span-12 flex items-center justify-between sm:col-span-1 sm:justify-end">
                    <span className="text-sm font-semibold tabular-nums sm:hidden">{formatGNF(lineTotal(item))}</span>
                    <button type="button" disabled={items.length === 1} onClick={() => setItems((l) => l.filter((i) => i.key !== item.key))} className="grid size-11 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-alerte disabled:opacity-30" aria-label={`Retirer l’article ${idx + 1}`}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <Button variant="secondary" className="mt-3" onClick={() => setItems((l) => [...l, emptyItem()])}><Plus size={18} /> Ajouter un article</Button>
          </Card>

          <Card><Field label="Commentaire (facultatif)">{(id) => <Textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field></Card>
        </div>

        <div className="space-y-4">
          <Card className="space-y-4 lg:sticky lg:top-20">
            <div className="flex justify-between text-sm"><span className="text-slate-500">Montant total</span><strong className="text-lg text-nuit tabular-nums">{formatGNF(total)}</strong></div>
            <Field label="Acompte versé (facultatif)">{(id) => <AmountInput id={id} value={downPayment} onValue={setDownPayment} />}</Field>
            {(downPayment ?? 0) > 0 && (
              <Field label="Mode de paiement de l’acompte">
                {(id) => (
                  <Select id={id} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                    {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>)}
                  </Select>
                )}
              </Field>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-sm">
              <span className="text-slate-500">Solde restant</span>
              <strong className={`text-lg tabular-nums ${remaining < 0 ? 'text-alerte' : 'text-nuit'}`}>{formatGNF(remaining)}</strong>
            </div>
            <FormError message={error} />
            <Button type="submit" className="w-full" disabled={busy}>Enregistrer la dette</Button>
          </Card>
        </div>
      </form>

      <Modal open={newContact} title="Nouveau contact" onClose={() => setNewContact(false)}>
        <ContactForm
          defaultFolderId={effectiveFolder}
          onDone={(c) => {
            setNewContact(false)
            if (c) { setFolderId(c.folder_id); setContactId(c.id) }
          }}
        />
      </Modal>
    </>
  )
}
