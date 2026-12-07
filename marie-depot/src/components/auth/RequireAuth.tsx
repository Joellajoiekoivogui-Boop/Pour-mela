import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../../hooks/useAuth'
import { consumeSignedOutByUser } from '../../services/auth'

/** En mode connecté, exige une session ; en mode local, laisse passer. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <p className="p-6 text-slate-500">Chargement…</p>
  if (status === 'signedOut') {
    const state = consumeSignedOutByUser() ? null : { from: location.pathname + location.search }
    return <Navigate to="/connexion" replace state={state} />
  }
  return children
}
