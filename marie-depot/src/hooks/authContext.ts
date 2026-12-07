import type { User } from '@supabase/supabase-js'
import { createContext } from 'react'

export type AuthStatus = 'loading' | 'local' | 'signedOut' | 'signedIn'

export interface AuthState {
  status: AuthStatus
  user: User | null
}

export const AuthContext = createContext<AuthState>({ status: 'loading', user: null })
