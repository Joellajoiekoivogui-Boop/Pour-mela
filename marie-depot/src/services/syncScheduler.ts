/**
 * Lance la synchronisation automatiquement (§13.4) :
 * au démarrage, au retour de la connexion, peu après chaque saisie, et toutes les minutes.
 * Expose l'état pour l'indicateur (§13.6).
 */
import { syncOnce, type SyncTransport } from './sync'
import { onLocalChange } from './syncSignal'

export type SyncPhase = 'disabled' | 'offline' | 'syncing' | 'synced' | 'error'

export interface SyncState {
  phase: SyncPhase
  lastSyncAt: string | null
  lastError: string | null
}

let state: SyncState = { phase: 'disabled', lastSyncAt: null, lastError: null }
const listeners = new Set<() => void>()

function setState(patch: Partial<SyncState>) {
  state = { ...state, ...patch }
  for (const l of listeners) l()
}

export function getSyncState(): SyncState {
  return state
}

export function subscribeSync(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

let transport: SyncTransport | null = null
let running: Promise<void> | null = null
let again = false
let debounce: ReturnType<typeof setTimeout> | undefined

function isNetworkError(e: unknown): boolean {
  const msg = String((e as { message?: string })?.message ?? e)
  return !navigator.onLine || /fetch|network|Failed to fetch|NetworkError|timeout/i.test(msg)
}

/** Lance un cycle maintenant (ou juste après celui en cours). */
export function syncNow(): Promise<void> {
  if (!transport) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  if (!navigator.onLine) {
    setState({ phase: 'offline' })
    return Promise.resolve()
  }
  const t = transport
  running = (async () => {
    setState({ phase: 'syncing' })
    try {
      const report = await syncOnce(t)
      setState({
        phase: report.rejected > 0 ? 'error' : 'synced',
        lastSyncAt: new Date().toISOString(),
        lastError: report.rejected > 0 ? `${report.rejected} opération(s) refusée(s) par le serveur` : null,
      })
    } catch (e) {
      setState(isNetworkError(e) ? { phase: 'offline' } : { phase: 'error', lastError: String((e as Error).message ?? e) })
    } finally {
      running = null
      if (again && transport === t) {
        again = false
        void syncNow()
      }
    }
  })()
  return running
}

/** Démarre la synchronisation automatique ; renvoie la fonction d'arrêt. */
export function startAutoSync(t: SyncTransport): () => void {
  transport = t
  void syncNow()
  const online = () => void syncNow()
  const offline = () => setState({ phase: 'offline' })
  window.addEventListener('online', online)
  window.addEventListener('offline', offline)
  const unsubscribe = onLocalChange(() => {
    clearTimeout(debounce)
    debounce = setTimeout(() => void syncNow(), 1500)
  })
  const timer = setInterval(() => void syncNow(), 60_000)
  return () => {
    transport = null
    clearTimeout(debounce)
    clearInterval(timer)
    unsubscribe()
    window.removeEventListener('online', online)
    window.removeEventListener('offline', offline)
    setState({ phase: 'disabled', lastError: null })
  }
}
