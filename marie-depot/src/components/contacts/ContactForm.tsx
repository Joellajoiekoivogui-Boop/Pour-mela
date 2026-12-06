import { useState, type FormEvent } from 'react'
import { useFolders } from '../../hooks/useData'
import { createContact, updateContact } from '../../services/repository'
import { CONTACT_TYPES, type Contact, type ContactType } from '../../types'
import { CONTACT_TYPE_LABELS } from '../../utils/labels'
import { Button } from '../ui/Button'
import { Field, FormError, Input, Select, Textarea } from '../ui/Field'

export function ContactForm({ contact, defaultFolderId, onDone }: { contact?: Contact; defaultFolderId?: string; onDone: (c?: Contact) => void }) {
  const folders = useFolders()?.filter((f) => !f.is_archived || f.id === contact?.folder_id)
  const [form, setForm] = useState({
    folder_id: contact?.folder_id ?? defaultFolderId ?? '',
    full_name: contact?.full_name ?? '',
    phone: contact?.phone ?? '',
    address: contact?.address ?? '',
    contact_type: (contact?.contact_type ?? 'client') as ContactType,
    notes: contact?.notes ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const folderId = form.folder_id || folders?.[0]?.id || ''

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const data = { ...form, folder_id: folderId }
      if (contact) {
        await updateContact(contact.id, data)
        onDone(contact)
      } else onDone(await createContact(data))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (folders && folders.length === 0) {
    return <p className="text-sm text-slate-600">Créez d’abord un dossier (menu « Mes dossiers ») pour y ranger vos contacts.</p>
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Nom complet">{(id) => <Input id={id} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} required autoFocus />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Téléphone">{(id) => <Input id={id} type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="Ex. 620 00 00 00" />}</Field>
        <Field label="Type">
          {(id) => (
            <Select id={id} value={form.contact_type} onChange={(e) => set('contact_type', e.target.value as ContactType)}>
              {CONTACT_TYPES.map((t) => <option key={t} value={t}>{CONTACT_TYPE_LABELS[t]}</option>)}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Dossier">
        {(id) => (
          <Select id={id} value={folderId} onChange={(e) => set('folder_id', e.target.value)}>
            {folders?.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Adresse (facultatif)">{(id) => <Input id={id} value={form.address} onChange={(e) => set('address', e.target.value)} />}</Field>
      <Field label="Notes (facultatif)">{(id) => <Textarea id={id} value={form.notes} onChange={(e) => set('notes', e.target.value)} />}</Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => onDone()}>Annuler</Button>
        <Button type="submit" disabled={busy}>{contact ? 'Enregistrer' : 'Ajouter le contact'}</Button>
      </div>
    </form>
  )
}
