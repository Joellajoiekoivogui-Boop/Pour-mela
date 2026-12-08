/**
 * Requêtes réactives (undefined = chargement, null = introuvable) : l'interface se met à jour dès qu'une table locale change.
 */
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/local/db'
import { getDebtDetails, getProfile, listDebtRows, pendingSyncCount, syncErrorCount } from '../services/repository'

export const useFolders = () => useLiveQuery(() => db.folders.orderBy('name').toArray(), [])
export const useFolder = (id?: string) => useLiveQuery(() => (id ? db.folders.get(id).then((f) => f ?? null) : null), [id])
export const useContacts = () => useLiveQuery(() => db.contacts.orderBy('full_name').toArray(), [])
export const useContact = (id?: string) => useLiveQuery(() => (id ? db.contacts.get(id).then((c) => c ?? null) : null), [id])
export const useDebtRows = () => useLiveQuery(() => listDebtRows(), [])
export const useDebtDetails = (id?: string) => useLiveQuery(() => (id ? getDebtDetails(id).then((d) => d ?? null) : null), [id])
export const usePayments = () => useLiveQuery(() => db.payments.orderBy('paid_at').reverse().toArray(), [])
export const useReversals = () =>
  useLiveQuery(() => db.debt_events.where('event_type').equals('payment_reversed').toArray(), [])
export const useRecentEvents = (limit = 8) =>
  useLiveQuery(() => db.debt_events.orderBy('created_at').reverse().limit(limit).toArray(), [limit])
export const useProfile = () => useLiveQuery(() => getProfile(), [])
export const usePendingSync = () => useLiveQuery(() => pendingSyncCount(), [])
export const useSyncErrorCount = () => useLiveQuery(() => syncErrorCount(), [])
export const useSyncErrors = () => useLiveQuery(() => db.sync_queue.where('status').equals('error').sortBy('seq'), [])
