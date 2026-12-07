import { Download, ImageUp } from 'lucide-react'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { AccountCard } from '../components/auth/AccountCard'
import { SyncIndicator } from '../components/layout/SyncIndicator'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, FormError, Input, Textarea } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useData'
import { pushProfile } from '../services/account'
import { exportAll, saveProfile } from '../services/repository'
import type { Profile } from '../types'

const MAX_LOGO_BYTES = 300 * 1024

export default function Settings() {
  const profile = useProfile()
  return (
    <>
      <PageHeader title="Paramètres" subtitle="Profil, entreprise, données" />
      {profile ? <ProfileForm key={profile.updated_at} profile={profile} /> : <p className="text-slate-500">Chargement…</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <AccountCard />
        <Card>
          <h2 className="font-semibold text-nuit">Synchronisation</h2>
          <div className="mt-2"><SyncIndicator /></div>
          <p className="mt-2 text-sm text-slate-500">Vos données sont enregistrées sur cet appareil (IndexedDB). La synchronisation automatique des dossiers, dettes et paiements avec le serveur arrive en phase 5.</p>
        </Card>
        <Card>
          <h2 className="font-semibold text-nuit">Exporter mes données</h2>
          <p className="mt-2 text-sm text-slate-500">Télécharge une copie complète (JSON) de vos dossiers, contacts, dettes et paiements. Conservez-la en lieu sûr.</p>
          <Button variant="secondary" className="mt-3" onClick={download}><Download size={16} /> Télécharger la sauvegarde</Button>
        </Card>
      </div>
    </>
  )
}

async function download() {
  const data = await exportAll()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `marie-depot-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

function ProfileForm({ profile }: { profile: Profile }) {
  const { user } = useAuth()
  const [form, setForm] = useState(profile)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const set = (k: keyof Profile, v: string) => { setSaved(false); setForm((f) => ({ ...f, [k]: v })) }

  function onLogo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return setError('Logo : formats acceptés PNG, JPEG ou WebP.')
    if (file.size > MAX_LOGO_BYTES) return setError('Logo : 300 Ko maximum.')
    const reader = new FileReader()
    reader.onload = () => set('business_logo', String(reader.result))
    reader.readAsDataURL(file)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const { id: _id, created_at: _c, updated_at: _u, ...patch } = form
      await saveProfile(patch)
      if (user) {
        // En ligne : le profil est aussi envoyé au serveur ; hors ligne, il reste en file d'attente.
        await pushProfile(user.id, patch).catch(() => undefined)
      }
      setSaved(true)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <Card className="space-y-4">
        <h2 className="font-semibold text-nuit">Mon profil</h2>
        <Field label="Nom complet">{(id) => <Input id={id} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />}</Field>
        <Field label="Adresse e-mail">{(id) => <Input id={id} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />}</Field>
        <Field label="Téléphone">{(id) => <Input id={id} type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />}</Field>
      </Card>
      <Card className="space-y-4">
        <h2 className="font-semibold text-nuit">Mon entreprise</h2>
        <div className="flex items-center gap-4">
          {form.business_logo ? <img src={form.business_logo} alt="Logo" className="size-16 rounded-lg border border-slate-200 object-contain" /> : <div className="grid size-16 place-items-center rounded-lg border border-dashed border-slate-300 text-slate-400"><ImageUp size={22} /></div>}
          <label className="cursor-pointer text-sm font-semibold text-primaire">
            Choisir un logo
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onLogo} className="sr-only" />
          </label>
          {form.business_logo && <button type="button" className="text-sm text-slate-500" onClick={() => set('business_logo', '')}>Retirer</button>}
        </div>
        <Field label="Nom commercial">{(id) => <Input id={id} value={form.business_name} onChange={(e) => set('business_name', e.target.value)} />}</Field>
        <Field label="Coordonnées (adresse, téléphone)">{(id) => <Textarea id={id} value={form.business_address} onChange={(e) => set('business_address', e.target.value)} />}</Field>
        <Field label="Pied de page des documents">{(id) => <Input id={id} value={form.receipt_footer} onChange={(e) => set('receipt_footer', e.target.value)} />}</Field>
        <Field label="Texte de remerciement">{(id) => <Input id={id} value={form.thank_you_text} onChange={(e) => set('thank_you_text', e.target.value)} />}</Field>
      </Card>
      <div className="flex items-center gap-3 md:col-span-2">
        <Button type="submit">Enregistrer</Button>
        {saved && <span className="text-sm text-emerald-600" role="status">Modifications enregistrées.</span>}
        <FormError message={error} />
      </div>
    </form>
  )
}
