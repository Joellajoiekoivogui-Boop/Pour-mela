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

  constructor(name = 'marie-depot') {
    super(name)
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

export function openOwnerDatabase(owner: string | null): void {
  const next = owner ?? LOCAL_OWNER_ID
  if (next === ownerId) return
  db.close()
  ownerId = next
  db = new MarieDepotDB(next === LOCAL_OWNER_ID ? 'marie-depot' : `marie-depot-${next}`)
}
