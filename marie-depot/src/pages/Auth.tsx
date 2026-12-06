import { Link } from 'react-router'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'

/**
 * Écrans d'authentification (module 1). Le branchement à Supabase Auth est prévu en phase 3 :
 * pour l'instant les formulaires sont désactivés et l'application fonctionne en mode local.
 */
function AuthShell({ title, children, footer }: { title: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid min-h-full place-items-center bg-nuit px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-lg bg-emeraude text-xl font-black text-nuit">M</div>
          <div><p className="font-bold text-nuit">Marie Dépôt</p><p className="text-xs text-slate-500">{title}</p></div>
        </div>
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Connexion en ligne bientôt disponible (Supabase, phase 3). Vos données restent sur cet appareil.</p>
        <fieldset disabled className="space-y-4">{children}</fieldset>
        <Link to="/" className="mt-4 block text-center text-sm font-semibold text-primaire">Continuer en mode local</Link>
        <p className="mt-4 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </div>
  )
}

export function Login() {
  return (
    <AuthShell title="Connexion" footer={<>Pas de compte ? <Link to="/inscription" className="text-primaire">Créer un compte</Link></>}>
      <Field label="Adresse e-mail">{(id) => <Input id={id} type="email" autoComplete="email" />}</Field>
      <Field label="Mot de passe">{(id) => <Input id={id} type="password" autoComplete="current-password" />}</Field>
      <Button type="submit" className="w-full">Se connecter</Button>
    </AuthShell>
  )
}

export function Register() {
  return (
    <AuthShell title="Inscription" footer={<>Déjà inscrit ? <Link to="/connexion" className="text-primaire">Se connecter</Link></>}>
      <Field label="Nom complet">{(id) => <Input id={id} autoComplete="name" />}</Field>
      <Field label="Adresse e-mail">{(id) => <Input id={id} type="email" autoComplete="email" />}</Field>
      <Field label="Téléphone (facultatif)">{(id) => <Input id={id} type="tel" autoComplete="tel" />}</Field>
      <Field label="Mot de passe">{(id) => <Input id={id} type="password" autoComplete="new-password" />}</Field>
      <Button type="submit" className="w-full">Créer mon compte</Button>
    </AuthShell>
  )
}
