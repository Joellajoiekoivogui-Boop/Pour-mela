import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Button } from '../components/ui/Button'
import { Field, FormError, Input } from '../components/ui/Field'
import { useAuth } from '../hooks/useAuth'
import { sendPasswordReset, signIn, signUp } from '../services/auth'

function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  const { status } = useAuth()
  return (
    <div className="grid min-h-full place-items-center bg-nuit px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-lg bg-emeraude text-xl font-black text-nuit">M</div>
          <div><p className="font-bold text-nuit">Marie Dépôt</p><p className="text-xs text-slate-500">{title}</p></div>
        </div>
        {status === 'local' ? (
          <>
            <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">La connexion en ligne n’est pas configurée sur cette installation. Vos données restent sur cet appareil.</p>
            <Link to="/" className="block text-center text-sm font-semibold text-primaire">Continuer en mode local</Link>
          </>
        ) : (
          <>
            {children}
            <p className="mt-4 text-center text-sm text-slate-500">{footer}</p>
          </>
        )}
      </div>
    </div>
  )
}

export function Login() {
  const { status } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (status === 'signedIn') return <Navigate to={from} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function forgot() {
    setError(null)
    try {
      await sendPasswordReset(email.trim())
      setInfo('Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être envoyé.')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <AuthShell title="Connexion" footer={<>Pas de compte ? <Link to="/inscription" className="font-semibold text-primaire">Créer un compte</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Adresse e-mail">{(id) => <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />}</Field>
        <Field label="Mot de passe">{(id) => <Input id={id} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />}</Field>
        <FormError message={error} />
        {info && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</Button>
        <button type="button" onClick={forgot} className="block w-full text-center text-sm text-slate-500 hover:text-nuit">Mot de passe oublié ?</button>
      </form>
    </AuthShell>
  )
}

export function Register() {
  const { status } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  if (status === 'signedIn') return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { needsConfirmation } = await signUp({ ...form, email: form.email.trim() })
      if (needsConfirmation) setDone(true)
      else navigate('/', { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Inscription" footer={<>Déjà inscrit ? <Link to="/connexion" className="font-semibold text-primaire">Se connecter</Link></>}>
      {done ? (
        <p role="status" className="rounded-lg bg-emerald-50 px-3 py-3 text-sm text-emerald-700">
          Compte créé. Ouvrez le lien de confirmation envoyé à <strong>{form.email}</strong>, puis connectez-vous.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Nom complet">{(id) => <Input id={id} autoComplete="name" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} required />}</Field>
          <Field label="Adresse e-mail">{(id) => <Input id={id} type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />}</Field>
          <Field label="Téléphone (facultatif)">{(id) => <Input id={id} type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />}</Field>
          <Field label="Mot de passe" hint="8 caractères minimum">{(id) => <Input id={id} type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={8} />}</Field>
          <FormError message={error} />
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Création…' : 'Créer mon compte'}</Button>
        </form>
      )}
    </AuthShell>
  )
}
