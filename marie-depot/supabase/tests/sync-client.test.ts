/**
 * Test d'intégration de la synchronisation : deux appareils d'un même compte
 * (deux bases IndexedDB) ↔ serveur PostgreSQL (PGlite + migrations + RLS).
 */
import 'fake-indexeddb/auto'
import type { PGlite } from '@electric-sql/pglite'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, MarieDepotDB, setDatabaseInstance } from '../../src/database/local/db'
import { addPayment, createContact, createDebt, createFolder, getDebtDetails, reversePayment, saveProfile, updateFolder } from '../../src/services/repository'
import { acceptRejectedPayment, retryOperation, syncOnce, type SyncTable, type SyncTransport } from '../../src/services/sync'
import { createTestServer, createUser, queryAs } from './pg'

const A = '11111111-1111-4111-8111-111111111111'
let server: PGlite
let dev1: MarieDepotDB
let dev2: MarieDepotDB
let online = true
let n = 0

/** Transport de test : mêmes appels que PostgREST, exécutés en tant que l'utilisateur A. */
const transport: SyncTransport = {
  async applyOperations(ops) {
    if (!online) throw new Error('Failed to fetch')
    const rows = await queryAs<{ r: never }>(server, A, 'select public.apply_operations($1::jsonb) as r', [JSON.stringify(ops)])
    return rows[0].r
  },
  async fetchChanges(table: SyncTable, since, limit) {
    if (!online) throw new Error('Failed to fetch')
    const rows = await queryAs(server, A, `select * from public.${table} where server_updated_at > $1 order by server_updated_at limit ${limit}`, [since])
    return JSON.parse(JSON.stringify(rows)) // comme une réponse JSON de PostgREST
  },
}

const on = (d: MarieDepotDB) => setDatabaseInstance(d, A)

beforeEach(async () => {
  online = true
  server = await createTestServer()
  await createUser(server, A, 'a@example.com')
  n += 1
  dev1 = new MarieDepotDB(`dev1-${n}`)
  dev2 = new MarieDepotDB(`dev2-${n}`)
})

async function setupDebt(total = 500_000, down = 0) {
  const folder = await createFolder({ name: 'Boutique', description: '', color: '#2563EB', icon: 'store' })
  const contact = await createContact({ folder_id: folder.id, full_name: 'Mamadou', phone: '620000000', address: '', contact_type: 'client', notes: '' })
  const debt = await createDebt({
    folder_id: folder.id, contact_id: contact.id, description: '', due_date: null, notes: '',
    items: [{ description: 'Ciment', quantity: total / 100_000, unit_price: 100_000 }], down_payment: down,
  })
  return { folder, contact, debt }
}

describe('synchronisation entre deux appareils', () => {
  it('opérations saisies hors ligne, envoyées au retour de la connexion, visibles sur l’autre appareil', async () => {
    on(dev1)
    online = false
    const { debt } = await setupDebt(500_000, 100_000)
    await addPayment({ debt_id: debt.id, amount: 150_000, payment_method: 'orange_money', reference: '', comment: '' })
    await expect(syncOnce(transport)).rejects.toThrow()
    expect(await db.sync_queue.where('status').equals('pending').count()).toBeGreaterThan(0)

    online = true
    const report = await syncOnce(transport)
    expect(report.rejected).toBe(0)
    expect(await db.sync_queue.where('status').notEqual('synced').count()).toBe(0)
    expect(await queryAs(server, A, 'select remaining_amount from debt_balances')).toEqual([{ remaining_amount: 250_000 }])

    on(dev2)
    await syncOnce(transport)
    const details = await getDebtDetails(debt.id)
    expect(details?.summary.remaining).toBe(250_000)
    expect(details?.items).toHaveLength(1)
    expect(details?.payments).toHaveLength(2)
  })

  it('synchroniser deux fois ne crée aucun doublon', async () => {
    on(dev1)
    const { debt } = await setupDebt()
    await addPayment({ debt_id: debt.id, amount: 1000, payment_method: 'especes', reference: '', comment: '' })
    await syncOnce(transport)
    // Simule une réponse perdue : l'appareil croit que tout est à renvoyer.
    await db.sync_queue.toCollection().modify({ status: 'pending' })
    const again = await syncOnce(transport)
    expect(again.rejected).toBe(0)
    expect(await queryAs(server, A, 'select count(*)::int as n from payments')).toEqual([{ n: 1 }])
    expect(await queryAs(server, A, 'select count(*)::int as n from debts')).toEqual([{ n: 1 }])
    expect(await db.payments.count()).toBe(1)
  })

  it('une annulation de paiement faite sur un appareil est appliquée sur l’autre', async () => {
    on(dev1)
    const { debt } = await setupDebt()
    const p = await addPayment({ debt_id: debt.id, amount: 200_000, payment_method: 'especes', reference: '', comment: '' })
    await syncOnce(transport)
    on(dev2)
    await syncOnce(transport)
    expect((await getDebtDetails(debt.id))?.summary.paid).toBe(200_000)
    on(dev1)
    await reversePayment(p.id, 'Erreur de saisie')
    await syncOnce(transport)
    on(dev2)
    await syncOnce(transport)
    expect((await getDebtDetails(debt.id))?.summary.paid).toBe(0)
  })

  it('conflit : deux appareils encaissent hors ligne plus que le solde → refus explicite, rien n’est perdu', async () => {
    on(dev1)
    const { debt } = await setupDebt(500_000)
    await syncOnce(transport)
    on(dev2)
    await syncOnce(transport)

    on(dev1)
    await addPayment({ debt_id: debt.id, amount: 300_000, payment_method: 'especes', reference: '', comment: '' })
    on(dev2)
    const p2 = await addPayment({ debt_id: debt.id, amount: 300_000, payment_method: 'especes', reference: '', comment: '' })

    on(dev1)
    expect((await syncOnce(transport)).rejected).toBe(0)
    on(dev2)
    const r = await syncOnce(transport)
    expect(r.rejected).toBe(1)
    const failed = await db.sync_queue.where('status').equals('error').toArray()
    expect(failed).toHaveLength(1)
    expect(failed[0].entity_id).toBe(p2.id)
    expect(failed[0].last_error).toMatch(/solde/)
    // Le paiement refusé est toujours là, et le paiement de l'autre appareil est arrivé.
    expect(await db.payments.get(p2.id)).toBeDefined()
    expect(await db.payments.count()).toBe(2)

    // Décision explicite : écarter le paiement refusé (avec motif), il reste dans l'historique.
    await acceptRejectedPayment(failed[0].id, 'Déjà encaissé sur l’autre téléphone')
    const details = await getDebtDetails(debt.id)
    expect(details?.payments).toHaveLength(2)
    expect(details?.summary.paid).toBe(300_000)
    expect(details?.summary.remaining).toBe(200_000)
    expect((await syncOnce(transport)).rejected).toBe(0)
    expect(await queryAs(server, A, 'select paid_amount from debt_balances')).toEqual([{ paid_amount: 300_000 }])
  })

  it('réessayer une opération refusée la renvoie', async () => {
    on(dev1)
    const { debt } = await setupDebt(500_000)
    await syncOnce(transport)
    // Paiement refusé par le serveur : on le provoque en encaissant directement côté serveur.
    await queryAs(server, A, `insert into payments (owner_id, debt_id, amount) values ($1, $2, 500000)`, [A, debt.id])
    await addPayment({ debt_id: debt.id, amount: 100_000, payment_method: 'especes', reference: '', comment: '' })
    await syncOnce(transport)
    const [failed] = await db.sync_queue.where('status').equals('error').toArray()
    expect(failed).toBeDefined()
    await retryOperation(failed.id)
    await syncOnce(transport)
    expect((await db.sync_queue.get(failed.id))?.status).toBe('error')
  })

  it('une modification locale non envoyée n’est pas écrasée par le serveur', async () => {
    on(dev1)
    const { folder } = await setupDebt()
    await syncOnce(transport)
    on(dev2)
    await syncOnce(transport)
    on(dev1)
    await new Promise((r) => setTimeout(r, 5))
    await updateFolder(folder.id, { name: 'Renommé sur 1' })
    await syncOnce(transport)
    on(dev2)
    online = false
    await new Promise((r) => setTimeout(r, 5))
    await updateFolder(folder.id, { name: 'Renommé sur 2' })
    online = true
    await syncOnce(transport) // envoie d'abord la modification la plus récente, puis récupère
    expect((await db.folders.get(folder.id))?.name).toBe('Renommé sur 2')
    on(dev1)
    await syncOnce(transport)
    expect((await db.folders.get(folder.id))?.name).toBe('Renommé sur 2')
  })

  it('une modification refusée par le serveur n’est pas écrasée par la récupération', async () => {
    on(dev1)
    const { folder } = await setupDebt()
    await syncOnce(transport)
    await updateFolder(folder.id, { name: 'Modifié, refusé' })
    // Le serveur refuse cette modification précise (cause quelconque).
    const refusing: SyncTransport = {
      ...transport,
      async applyOperations(ops) {
        return ops.map((o) => ({ operation_id: o.operation_id, status: 'error' as const, code: '23514', message: 'refus simulé' }))
      },
    }
    const r = await syncOnce(refusing)
    expect(r.rejected).toBe(1)
    expect((await db.folders.get(folder.id))?.name).toBe('Modifié, refusé')
    // Le serveur a toujours l'ancienne version ; la récupération forcée ne l'impose pas.
    await db.meta.clear()
    await syncOnce(refusing)
    expect((await db.folders.get(folder.id))?.name).toBe('Modifié, refusé')
  })

  it('le profil de l’entreprise suit le compte', async () => {
    on(dev1)
    await saveProfile({ business_name: 'Dépôt Kaloum' })
    await syncOnce(transport)
    on(dev2)
    await syncOnce(transport)
    expect((await db.profile.get(A))?.business_name).toBe('Dépôt Kaloum')
  })
})
