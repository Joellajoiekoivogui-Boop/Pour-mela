import { useEffect, useState, type ReactNode } from 'react'
import { openOwnerDatabase } from '../../database/local/db'
import { AuthContext, type AuthState } from '../../hooks/authContext'
import { registerDevice } from '../../services/account'
import { startAutoSync } from '../../services/syncScheduler'
import { supabaseTransport } from '../../services/syncTransport'
import { supabase } from '../../services/supabase'

/**
 * Suit la session Supabase et ouvre la base locale du compte connecté.
 * Les enfants sont remontés (key) à chaque changement de compte : aucune donnée
 * d'un compte ne reste affichée pour un autre.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(supabase ? { status: 'loading', user: null } : { status: 'local', user: null })

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null
      openOwnerDatabase(user?.id ?? null)
      setState((prev) => (prev.user?.id === user?.id && prev.status !== 'loading' ? { ...prev, user } : { status: user ? 'signedIn' : 'signedOut', user }))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = state.user?.id
  useEffect(() => {
    if (!userId) return
    // Hors des callbacks d'authentification, comme le recommande Supabase.
    registerDevice(userId).catch((e) => console.warn('Enregistrement de l’appareil impossible', e))
    // La synchronisation (dossiers, contacts, dettes, paiements, profil) démarre avec la session.
    return supabase ? startAutoSync(supabaseTransport(supabase)) : undefined
  }, [userId])

  return (
    <AuthContext.Provider value={state}>
      <div key={userId ?? state.status} className="contents">{children}</div>
    </AuthContext.Provider>
  )
}
