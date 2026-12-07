/**
 * Authentification (module 1) via Supabase Auth.
 */
import { z } from 'zod'
import { supabase } from './supabase'

function client() {
  if (!supabase) throw new Error('La connexion en ligne n’est pas configurée sur cette installation.')
  return supabase
}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Adresse e-mail ou mot de passe incorrect.',
  user_already_exists: 'Un compte existe déjà avec cette adresse e-mail.',
  email_not_confirmed: 'Confirmez d’abord votre adresse e-mail (lien reçu par e-mail).',
  weak_password: 'Mot de passe trop faible : choisissez-en un plus long.',
  over_email_send_rate_limit: 'Trop de tentatives. Réessayez dans quelques minutes.',
  signup_disabled: 'Les inscriptions sont désactivées.',
  email_address_invalid: 'Adresse e-mail invalide.',
  same_password: 'Le nouveau mot de passe doit être différent de l’ancien.',
}

/** Traduit une erreur Supabase en message compréhensible. */
export function authErrorMessage(err: unknown): string {
  const e = err as { code?: string; message?: string; name?: string }
  if (e?.code && AUTH_MESSAGES[e.code]) return AUTH_MESSAGES[e.code]
  if (e?.name === 'AuthRetryableFetchError' || /fetch/i.test(e?.message ?? '')) {
    return 'Impossible de joindre le serveur. Vérifiez votre connexion Internet.'
  }
  return e?.message || 'Une erreur est survenue.'
}

const password = z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
const email = z.email('Adresse e-mail invalide.')

export const registerSchema = z.object({
  full_name: z.string().trim().min(1, 'Le nom complet est obligatoire.'),
  email,
  phone: z.string().trim().regex(/^[+\d\s]*$/, 'Numéro de téléphone invalide.'),
  password,
})
export type RegisterInput = z.infer<typeof registerSchema>

function check<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data)
  if (!r.success) throw new Error(r.error.issues[0].message)
  return r.data
}

/** Renvoie true si une confirmation par e-mail est nécessaire avant la connexion. */
export async function signUp(input: RegisterInput): Promise<{ needsConfirmation: boolean }> {
  const data = check(registerSchema, input)
  const { data: res, error } = await client().auth.signUp({
    email: data.email,
    password: data.password,
    options: { data: { full_name: data.full_name, phone: data.phone } },
  })
  if (error) throw new Error(authErrorMessage(error))
  return { needsConfirmation: !res.session }
}

export async function signIn(emailValue: string, passwordValue: string): Promise<void> {
  check(email, emailValue)
  const { error } = await client().auth.signInWithPassword({ email: emailValue, password: passwordValue })
  if (error) throw new Error(authErrorMessage(error))
}

let signedOutByUser = false

/** Vrai une seule fois après une déconnexion volontaire (pour ne pas revenir à la page précédente). */
export function consumeSignedOutByUser(): boolean {
  const v = signedOutByUser
  signedOutByUser = false
  return v
}

export async function signOut(): Promise<void> {
  signedOutByUser = true
  const { error } = await client().auth.signOut()
  if (error) throw new Error(authErrorMessage(error))
}

export async function updatePassword(newPassword: string): Promise<void> {
  check(password, newPassword)
  const { error } = await client().auth.updateUser({ password: newPassword })
  if (error) throw new Error(authErrorMessage(error))
}

export async function sendPasswordReset(emailValue: string): Promise<void> {
  check(email, emailValue)
  const { error } = await client().auth.resetPasswordForEmail(emailValue, { redirectTo: `${location.origin}/parametres` })
  if (error) throw new Error(authErrorMessage(error))
}
