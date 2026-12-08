import { useSyncExternalStore } from 'react'
import { getSyncState, subscribeSync } from '../services/syncScheduler'

export function useSyncState() {
  return useSyncExternalStore(subscribeSync, getSyncState, getSyncState)
}
