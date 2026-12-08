/**
 * Synchronisation hors ligne ↔ serveur (module 10, §13.4 et §13.5).
 *
 * Cycle : 1) envoi des opérations locales en attente, dans l'ordre (seq) ;
 *         2) récupération des changements du serveur depuis le dernier curseur ;
 *         3) mise à jour de l'état affiché.
 *
 * Garanties :
 * - idempotence : chaque opération porte un operation_id ; le serveur ignore une
 *   opération déjà reçue, et les identifiants d'entités sont fixés par l'appareil ;
 * - aucune opération financière ne disparaît : une opération refusée reste dans la
 *   file avec le statut « error » et son motif, jusqu'à décision de l'utilisateur ;
 * - une modification locale non envoyée n'est jamais écrasée par la récupération.
 */
import { currentOwnerId, db } from '../database/local/db'
import type { DebtEvent, SyncOperation } from '../types'

export type SyncTable = 'profiles' | 'folders' | 'contacts' | 'debts' | 'debt_items' | 'payments' | 'debt_events'
/** Ordre de récupération : les parents avant les enfants. */
export const PULL_TABLES: SyncTable[] = ['profiles', 'folders', 'contacts', 'debts', 'debt_items', 'payments', 'debt_events']
const MUTABLE: SyncTable[] = ['profiles', 'folders', 'contacts', 'debts']

export interface OutgoingOperation {
  operation_id: string
  entity_type: string
  entity_id: string
  operation_type: 'insert' | 'update'
  payload: Record<string, unknown>
}

export interface OperationResult {
  operation_id: string
  status: 'applied' | 'unchanged' | 'duplicate' | 'error'
  code?: string
  message?: string
}

/** Échanges avec le serveur ; implémenté par Supabase en production, par PGlite dans les tests. */
export interface SyncTransport {
  applyOperations(ops: OutgoingOperation[]): Promise<OperationResult[]>
  fetchChanges(table: SyncTable, since: string, limit: number): Promise<Record<string, unknown>[]>
  markDeviceSynced?(): Promise<void>
}

export interface SyncReport {
  sent: number
  rejected: number
  received: number
}

const BATCH = 200
const PAGE = 1000
/** Recouvrement du curseur : rattrape les écritures validées juste après la lecture précédente. */
const OVERLAP_MS = 60_000
/** Erreur de clé étrangère : souvent un parent pas encore arrivé ; on réessaie quelques fois. */
const RETRYABLE_CODES = new Set(['23503', '40001', '40P01'])
const MAX_RETRIES = 5

const now = () => new Date().toISOString()

/* -------------------------------------------------------------------- Envoi */

async function pushOnce(transport: SyncTransport): Promise<{ sent: number; rejected: number; more: boolean }> {
  const pending = await db.sync_queue.where('status').equals('pending').sortBy('seq')
  if (pending.length === 0) return { sent: 0, rejected: 0, more: false }
  const batch = pending.slice(0, BATCH)
  const owner = currentOwnerId()

  // Une création de dette part avec ses articles : le serveur vérifie le total aussitôt.
  const debtInserts = new Set(batch.filter((o) => o.entity_type === 'debts' && o.operation_type === 'insert').map((o) => o.entity_id))
  const itemOps = pending.filter((o) => o.entity_type === 'debt_items' && debtInserts.has((o.payload as { debt_id: string }).debt_id))
  const children = new Map<string, SyncOperation[]>()
  for (const it of itemOps) {
    const debtId = (it.payload as { debt_id: string }).debt_id
    children.set(debtId, [...(children.get(debtId) ?? []), it])
  }
  const folded = new Set(itemOps.map((o) => o.id))

  const outgoing: OutgoingOperation[] = []
  const sentOps: SyncOperation[] = []
  for (const op of batch) {
    if (folded.has(op.id)) continue
    const payload = { ...(op.payload as Record<string, unknown>) }
    if (op.entity_type === 'debt_items') payload.owner_id = owner
    if (op.entity_type === 'debts' && op.operation_type === 'insert') {
      payload.items = (children.get(op.entity_id) ?? []).map((c) => ({ ...(c.payload as object), owner_id: owner }))
    }
    outgoing.push({ operation_id: op.operation_id, entity_type: op.entity_type, entity_id: op.entity_id, operation_type: op.operation_type, payload })
    sentOps.push(op)
  }

  const results = await transport.applyOperations(outgoing)
  const byId = new Map(results.map((r) => [r.operation_id, r]))
  let sent = 0
  let rejected = 0
  const t = now()
  await db.transaction('rw', db.sync_queue, async () => {
    for (const op of sentOps) {
      const r = byId.get(op.operation_id)
      if (!r) continue // pas de réponse : l'opération reste en attente
      const related = op.entity_type === 'debts' ? children.get(op.entity_id) ?? [] : []
      if (r.status === 'error') {
        const retryable = r.code !== undefined && RETRYABLE_CODES.has(r.code) && op.retry_count + 1 < MAX_RETRIES
        const patch = { status: retryable ? ('pending' as const) : ('error' as const), retry_count: op.retry_count + 1, last_error: r.message ?? 'Refusé par le serveur' }
        await db.sync_queue.update(op.id, patch)
        for (const c of related) await db.sync_queue.update(c.id, patch)
        if (!retryable) rejected += 1
      } else {
        await db.sync_queue.update(op.id, { status: 'synced', synced_at: t, last_error: undefined })
        for (const c of related) await db.sync_queue.update(c.id, { status: 'synced', synced_at: t })
        sent += 1 + related.length
      }
    }
  })
  const stillPending = await db.sync_queue.where('status').equals('pending').count()
  // On continue tant que des opérations avancent (évite une boucle sur des réessais).
  return { sent, rejected, more: stillPending > 0 && sent + rejected > 0 }
}

/* ------------------------------------------------------------ Récupération */

const TIMESTAMP_FIELDS = ['created_at', 'updated_at', 'paid_at', 'cancelled_at', 'synced_at']

/** Convertit une ligne serveur au format local (dates ISO « Z », sans colonnes serveur). */
function toLocal(row: Record<string, unknown>): Record<string, unknown> {
  const { server_updated_at: _s, ...rest } = row
  for (const f of TIMESTAMP_FIELDS) {
    if (typeof rest[f] === 'string') rest[f] = new Date(rest[f] as string).toISOString()
  }
  return rest
}

async function pullTable(transport: SyncTransport, table: SyncTable): Promise<number> {
  const key = `cursor:${table}`
  const stored = (await db.meta.get(key))?.value
  let since = stored ? new Date(new Date(stored).getTime() - OVERLAP_MS).toISOString() : '1970-01-01T00:00:00.000Z'
  let cursor = stored ?? since
  let received = 0

  for (;;) {
    const rows = await transport.fetchChanges(table, since, PAGE)
    if (rows.length === 0) break
    // Une entité modifiée localement et pas encore acceptée par le serveur n'est pas écrasée.
    const blocked = MUTABLE.includes(table)
      ? new Set((await db.sync_queue.where('status').anyOf('pending', 'error').toArray()).filter((o) => o.entity_type === table).map((o) => o.entity_id))
      : new Set<string>()
    const local = rows.filter((r) => !blocked.has(r.id as string)).map(toLocal)
    if (local.length) await db.table(table === 'profiles' ? 'profile' : table).bulkPut(local)
    received += local.length
    const last = rows[rows.length - 1].server_updated_at as string
    if (new Date(last).getTime() > new Date(cursor).getTime()) cursor = new Date(last).toISOString()
    if (rows.length < PAGE) break
    since = last
  }
  await db.meta.put({ key, value: cursor })
  return received
}

/* ------------------------------------------------------------------- Cycle */

export async function syncOnce(transport: SyncTransport): Promise<SyncReport> {
  let sent = 0
  let rejected = 0
  for (let round = 0; round < 50; round++) {
    const r = await pushOnce(transport)
    sent += r.sent
    rejected += r.rejected
    if (!r.more) break
  }
  let received = 0
  for (const table of PULL_TABLES) received += await pullTable(transport, table)
  await transport.markDeviceSynced?.()
  return { sent, rejected, received }
}

/* ------------------------------------------------------ Résolution des conflits */

/** Renvoie au serveur une opération refusée (après correction de la cause, par exemple). */
export async function retryOperation(id: string): Promise<void> {
  await db.sync_queue.update(id, { status: 'pending', retry_count: 0 })
}

/**
 * Accepte le refus d'un paiement par le serveur : le paiement reste dans l'historique
 * de cet appareil, neutralisé par une annulation traçable locale (il n'a jamais existé
 * sur le serveur, l'annulation n'y est donc pas envoyée).
 */
export async function acceptRejectedPayment(id: string, reason: string): Promise<void> {
  const why = reason.trim()
  if (!why) throw new Error('Le motif est obligatoire.')
  await db.transaction('rw', db.sync_queue, db.debt_events, async () => {
    const op = await db.sync_queue.get(id)
    if (!op || op.status !== 'error') throw new Error('Opération introuvable ou déjà traitée.')
    if (op.entity_type !== 'payments') throw new Error('Seuls les paiements refusés peuvent être écartés ainsi.')
    const p = op.payload as { id: string; debt_id: string; amount: number }
    const ev: DebtEvent = {
      id: crypto.randomUUID(),
      owner_id: currentOwnerId(),
      debt_id: p.debt_id,
      event_type: 'payment_reversed',
      amount: -p.amount,
      description: `Paiement refusé par le serveur : ${why}`,
      related_event_id: p.id,
      created_at: now(),
    }
    await db.debt_events.add(ev)
    await db.sync_queue.update(id, { status: 'rejected' })
  })
}
