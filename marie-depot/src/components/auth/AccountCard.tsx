import { LogOut, MonitorSmartphone } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { listDevices, localDeviceId, type Device } from '../../services/account'
import { signOut, updatePassword } from '../../services/auth'
import { fmtDate, fmtDateTime } from '../../utils/labels'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field, FormError, Input } from '../ui/Field'

export function AccountCard() {
  const { status, user } = useAuth()
  const [devices, setDevices] = useState<Device[] | null>(null)
  const [deviceError, setDeviceError] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [pwMessage, setPwMessage] = useState<string | null>(null)
  const [pwError, setPwError] = useState<string | null>(null)

  useEffect(() => {
    if (status !== 'signedIn') return
    listDevices().then(setDevices).catch(() => setDeviceError('Liste des appareils indisponible (hors connexion ?).'))
  }, [status])

  if (status === 'local') {
    return (
      <Card>
        <h2 className="font-semibold text-nuit">Compte</h2>
        <p className="mt-2 text-sm text-slate-500">Mode local : la connexion en ligne n’est pas configurée sur cette installation (voir le README, variables VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY).</p>
      </Card>
    )
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    setPwError(null)
    setPwMessage(null)
    try {
      await updatePassword(password)
      setPassword('')
      setPwMessage('Mot de passe modifié.')
    } catch (err) {
      setPwError((err as Error).message)
    }
  }

  const thisDevice = localDeviceId()
  return (
    <Card className="space-y-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-nuit">Compte</h2>
          <p className="text-sm text-slate-500">Connecté avec {user?.email}{user?.created_at && ` · inscrit le ${fmtDate(user.created_at)}`}</p>
        </div>
        <Button variant="secondary" onClick={() => signOut()}><LogOut size={16} /> Se déconnecter</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={changePassword} className="space-y-3">
          <Field label="Nouveau mot de passe" hint="8 caractères minimum">{(id) => <Input id={id} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />}</Field>
          <FormError message={pwError} />
          {pwMessage && <p role="status" className="text-sm text-emerald-600">{pwMessage}</p>}
          <Button type="submit" variant="secondary">Modifier le mot de passe</Button>
        </form>
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Appareils</p>
          {deviceError && <p className="text-sm text-slate-500">{deviceError}</p>}
          <ul className="space-y-2">
            {devices?.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-lg bg-fond px-3 py-2 text-sm">
                <MonitorSmartphone size={18} className="text-slate-500" aria-hidden />
                <div className="min-w-0">
                  <p className="font-medium text-nuit">{d.device_name || d.platform}{d.id === thisDevice && <span className="ml-2 text-xs text-emerald-600">(cet appareil)</span>}</p>
                  <p className="text-xs text-slate-500">Ajouté le {fmtDate(d.created_at)} · {d.last_sync_at ? `synchronisé le ${fmtDateTime(d.last_sync_at)}` : 'jamais synchronisé'}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  )
}
