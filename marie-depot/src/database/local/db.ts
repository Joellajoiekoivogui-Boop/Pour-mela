/**
 * Base locale Web (IndexedDB via Dexie).
 * En phase 7, une implémentation SQLite (Capacitor) exposera les mêmes services ;
 * les composants ne doivent jamais importer ce fichier directement, seulement src/services.
 */
import Dexie, { type EntityTable } from 'dexie'
import type {
  Contact,
  Debt,
  DebtEvent,
  DebtItem,
  Folder,
  Payment,
  Profile,
  SyncOperation,
} from '../../types'

export class MarieDepotDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>
  folders!: EntityTable<Folder, 'id'>
  contacts!: EntityTable<Contact, 'id'>
  debts!: EntityTable<Debt, 'id'>
  debt_items!: EntityTable<DebtItem, 'id'>
  payments!: EntityTable<Payment, 'id'>
  debt_events!: EntityTable<DebtEvent, 'id'>
  sync_queue!: EntityTable<SyncOperation, 'id'>
  meta!: EntityTable<{ key: string; value: string }, 'key'>

  constructor(name = 'marie-depot', options?: ConstructorParameters<typeof Dexie>[1]) {
    super(name, options)
    // Les booléens ne sont pas indexables dans IndexedDB : is_archived est filtré en mémoire.
    this.version(1).stores({
      profile: 'id',
      folders: 'id, name, created_at',
      contacts: 'id, folder_id, full_name, phone, created_at',
      debts: 'id, folder_id, contact_id, &reference, due_date, created_at',
      debt_items: 'id, debt_id',
      payments: 'id, debt_id, paid_at',
      debt_events: 'id, debt_id, event_type, created_at',
      sync_queue: 'id, &operation_id, status, entity_id, created_at',
    })
    // Phase 5 : ordre strict des opérations (seq) et curseurs de synchronisation (meta).
    this.version(2)
      .stores({
        sync_queue: 'id, &operation_id, status, entity_id, created_at, seq',
        meta: 'key',
      })
      .upgrade(async (tx) => {
        let seq = 0
        await tx.table('sync_queue').orderBy('created_at').modify((op: SyncOperation) => {
          op.seq = ++seq
        })
      })
  }
}

/** Propriétaire des données en mode local (aucun compte Supabase configuré ou connecté). */
export const LOCAL_OWNER_ID = 'local-owner'

let ownerId = LOCAL_OWNER_ID

/**
 * Base de l'utilisateur courant. Chaque compte a sa propre base sur l'appareil :
 * deux personnes qui se connectent sur le même téléphone ne voient jamais
 * les données l'une de l'autre (RG15). Le mode local garde la base historique « marie-depot ».
 * `db` est une liaison vivante : les modules qui l'importent voient toujours la base courante.
 */
export let db = new MarieDepotDB()

export function currentOwnerId(): string {
  return ownerId
}

/** Réservé aux tests : simuler plusieurs appareils d'un même compte. */
export function setDatabaseInstance(instance: MarieDepotDB, owner: string): void {
  db = instance
  ownerId = owner
}

let lastSeq = 0
/** Numéro d'ordre strictement croissant pour la file de synchronisation. */
export function nextSeq(): number {
  lastSeq = Math.max(Date.now() * 1000, lastSeq + 1)
  return lastSeq
}

export function openOwnerDatabase(owner: string | null): void {
  const next = owner ?? LOCAL_OWNER_ID
  if (next === ownerId) return
  db.close()
  ownerId = next
  db = new MarieDepotDB(next === LOCAL_OWNER_ID ? 'marie-depot' : `marie-depot-${next}`)
}
