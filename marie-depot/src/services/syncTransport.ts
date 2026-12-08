/** Transport de synchronisation vers Supabase (PostgREST + fonction apply_operations). */
import type { SupabaseClient } from '@supabase/supabase-js'
import { localDeviceId } from './account'
import type { OperationResult, SyncTransport } from './sync'

export function supabaseTransport(client: SupabaseClient): SyncTransport {
  return {
    async applyOperations(ops) {
      const { data, error } = await client.rpc('apply_operations', { ops })
      if (error) throw error
      return data as OperationResult[]
    },
    async fetchChanges(table, since, limit) {
      const { data, error } = await client
        .from(table)
        .select('*')
        .gt('server_updated_at', since)
        .order('server_updated_at')
        .limit(limit)
      if (error) throw error
      return data as Record<string, unknown>[]
    },
    async markDeviceSynced() {
      await client.from('devices').update({ last_sync_at: new Date().toISOString() }).eq('id', localDeviceId())
    },
  }
}
