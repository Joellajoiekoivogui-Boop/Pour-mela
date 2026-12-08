/** Tests de apply_operations (synchronisation côté serveur). */
import type { PGlite } from '@electric-sql/pglite'
import { beforeEach, describe, expect, it } from 'vitest'
import { createTestServer, createUser, queryAs } from './pg'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
let db: PGlite
const id = () => crypto.randomUUID()
const T0 = '2026-12-07T08:00:00.000Z'

beforeEach(async () => {
  db = await createTestServer()
  await createUser(db, A, 'a@example.com')
  await createUser(db, B, 'b@example.com')
})

interface Result { operation_id: string; status: string; code?: string; message?: string }
const apply = async (user: string, ops: unknown[]) =>
  (await queryAs<{ r: Result[] }>(db, user, 'select public.apply_operations($1::jsonb) as r', [JSON.stringify(ops)]))[0].r

const op = (entity_type: string, payload: Record<string, unknown>, operation_type = 'insert') => ({
  operation_id: id(), entity_type, entity_id: payload.id, operation_type, payload,
})

function graph(owner = A) {
  const folder = { id: id(), owner_id: owner, name: 'Boutique', description: '', color: '#2563EB', icon: 'store', is_archived: false, created_at: T0, updated_at: T0 }
  const contact = { id: id(), owner_id: owner, folder_id: folder.id, full_name: 'Mamadou', phone: '', address: '', photo_url: '', contact_type: 'client', notes: '', is_archived: false, created_at: T0, updated_at: T0 }
  const debtId = id()
  const debt = {
    id: debtId, owner_id: owner, folder_id: folder.id, contact_id: contact.id, reference: 'MD-20261207-ABCD', description: '', total_amount: 500000,
    due_date: null, notes: '', cancelled_at: null, cancel_reason: '', created_at: T0, updated_at: T0,
    items: [{ id: id(), owner_id: owner, debt_id: debtId, description: 'Ciment', quantity: 5, unit_price: 100000, line_total: 500000, created_at: T0 }],
  }
  return { folder, contact, debt }
}

const payment = (debt: string, amount: number, owner = A) => ({ id: id(), owner_id: owner, debt_id: debt, kind: 'remboursement', amount, payment_method: 'especes', reference: '', comment: '', paid_at: T0, created_at: T0 })

describe('apply_operations', () => {
  it('applique un lot complet : dossier, contact, dette avec articles, paiement', async () => {
    const g = graph()
    const r = await apply(A, [op('folders', g.folder), op('contacts', g.contact), op('debts', g.debt), op('payments', payment(g.debt.id, 100000))])
    expect(r.map((x) => x.status)).toEqual(['applied', 'applied', 'applied', 'applied'])
    expect(await queryAs(db, A, 'select remaining_amount from debt_balances')).toEqual([{ remaining_amount: 400000 }])
    expect(await queryAs(db, A, 'select count(*)::int as n from debt_items')).toEqual([{ n: 1 }])
  })

  it('idempotent : rejouer le même lot ne crée aucun doublon (RG12)', async () => {
    const g = graph()
    const ops = [op('folders', g.folder), op('contacts', g.contact), op('debts', g.debt), op('payments', payment(g.debt.id, 100000))]
    await apply(A, ops)
    const again = await apply(A, ops)
    expect(again.map((x) => x.status)).toEqual(['duplicate', 'duplicate', 'duplicate', 'duplicate'])
    expect(await queryAs(db, A, 'select count(*)::int as n from payments')).toEqual([{ n: 1 }])
  })

  it('même paiement renvoyé avec une nouvelle opération : toujours un seul paiement', async () => {
    const g = graph()
    const p = payment(g.debt.id, 100000)
    await apply(A, [op('folders', g.folder), op('contacts', g.contact), op('debts', g.debt), op('payments', p)])
    const r = await apply(A, [op('payments', p)])
    expect(r[0].status).toBe('unchanged')
    expect(await queryAs(db, A, 'select count(*)::int as n from payments')).toEqual([{ n: 1 }])
  })

  it('une erreur n’annule pas les autres opérations du lot', async () => {
    const g = graph()
    const r = await apply(A, [
      op('folders', g.folder),
      op('payments', payment(id(), 10)), // dette inconnue
      op('contacts', g.contact),
    ])
    expect(r.map((x) => x.status)).toEqual(['applied', 'error', 'applied'])
    expect(r[1].code).toBe('23503')
  })

  it('conflit RG07 : deux appareils encaissent hors ligne plus que le solde → le second est refusé, pas perdu', async () => {
    const g = graph()
    await apply(A, [op('folders', g.folder), op('contacts', g.contact), op('debts', g.debt)])
    const r1 = await apply(A, [op('payments', payment(g.debt.id, 300000))])
    const r2 = await apply(A, [op('payments', payment(g.debt.id, 300000))])
    expect(r1[0].status).toBe('applied')
    expect(r2[0]).toMatchObject({ status: 'error', code: '23514' })
    expect(r2[0].message).toMatch(/solde/)
  })

  it('dette dont le total ne correspond pas aux articles : refusée seule', async () => {
    const g = graph()
    const bad = { ...g.debt, total_amount: 999 }
    const r = await apply(A, [op('folders', g.folder), op('contacts', g.contact), op('debts', bad)])
    expect(r.map((x) => x.status)).toEqual(['applied', 'applied', 'error'])
    expect(await queryAs(db, A, 'select count(*)::int as n from debts')).toEqual([{ n: 0 }])
  })

  it('modification : la plus récente gagne, une plus ancienne est ignorée', async () => {
    const g = graph()
    await apply(A, [op('folders', g.folder)])
    await apply(A, [op('folders', { ...g.folder, name: 'Nouveau', updated_at: '2026-12-07T10:00:00.000Z' }, 'update')])
    const old = await apply(A, [op('folders', { ...g.folder, name: 'Ancien', updated_at: '2026-12-07T09:00:00.000Z' }, 'update')])
    expect(old[0].status).toBe('unchanged')
    expect(await queryAs(db, A, 'select name from folders')).toEqual([{ name: 'Nouveau' }])
  })

  it('les champs financiers d’une dette ne sont pas modifiés par une synchronisation', async () => {
    const g = graph()
    await apply(A, [op('folders', g.folder), op('contacts', g.contact), op('debts', g.debt)])
    const { items: _i, ...d } = g.debt
    await apply(A, [op('debts', { ...d, total_amount: 1, description: 'Livraison', updated_at: '2026-12-07T10:00:00.000Z' }, 'update')])
    expect(await queryAs(db, A, 'select total_amount, description from debts')).toEqual([{ total_amount: 500000, description: 'Livraison' }])
  })

  it('refuse d’écrire pour un autre compte', async () => {
    const g = graph(A)
    const r = await apply(B, [op('folders', g.folder)])
    expect(r[0]).toMatchObject({ status: 'error', code: '42501' })
    expect(await queryAs(db, A, 'select count(*)::int as n from folders')).toEqual([{ n: 0 }])
  })

  it('met à jour le profil', async () => {
    // Horodatage postérieur à la création du profil (faite à l'heure réelle du serveur).
    const later = new Date(Date.now() + 60_000).toISOString()
    await apply(A, [op('profiles', { id: A, business_name: 'Dépôt A', updated_at: later }, 'update')])
    expect(await queryAs(db, A, 'select business_name from profiles')).toEqual([{ business_name: 'Dépôt A' }])
  })

  it('pose un curseur serveur croissant (server_updated_at)', async () => {
    const g = graph()
    await apply(A, [op('folders', g.folder)])
    const [{ t: t1 }] = await queryAs<{ t: string }>(db, A, 'select server_updated_at as t from folders')
    await apply(A, [op('folders', { ...g.folder, name: 'X', updated_at: '2026-12-07T10:00:00.000Z' }, 'update')])
    const [{ t: t2 }] = await queryAs<{ t: string }>(db, A, 'select server_updated_at as t from folders')
    expect(new Date(t2).getTime()).toBeGreaterThan(new Date(t1).getTime())
  })

  it('refuse un visiteur non connecté', async () => {
    await db.exec(`set role anon;`)
    await expect(db.query(`select public.apply_operations('[]'::jsonb)`)).rejects.toThrow(/permission denied/)
    await db.exec('reset role')
  })
})
