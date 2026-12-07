import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { currentOwnerId, db, openOwnerDatabase } from '../database/local/db'
import {
  addPayment,
  archiveFolder,
  cancelDebt,
  createContact,
  createDebt,
  createFolder,
  getDebtDetails,
  reversePayment,
  updateFolder,
} from './repository'

beforeEach(async () => {
  openOwnerDatabase(null)
  await Promise.all(db.tables.map((t) => t.clear()))
})

async function setup() {
  const folder = await createFolder({ name: 'Boutique', description: '', color: '#2563EB', icon: 'store' })
  const contact = await createContact({
    folder_id: folder.id,
    full_name: 'Mamadou Diallo',
    phone: '620000000',
    address: '',
    contact_type: 'client',
    notes: '',
  })
  return { folder, contact }
}

describe('dossiers', () => {
  it('crée un dossier et l’inscrit dans la file de synchronisation', async () => {
    const { folder } = await setup()
    expect(folder.is_archived).toBe(false)
    const ops = await db.sync_queue.where({ entity_id: folder.id }).toArray()
    expect(ops).toHaveLength(1)
    expect(ops[0].status).toBe('pending')
  })

  it('l’archivage conserve les contacts et les dettes (RG13)', async () => {
    const { folder, contact } = await setup()
    await createDebt({
      folder_id: folder.id,
      contact_id: contact.id,
      description: 'Riz',
      due_date: null,
      notes: '',
      items: [{ description: 'Sac de riz', quantity: 2, unit_price: 350_000 }],
      down_payment: 0,
    })
    await archiveFolder(folder.id, true)
    expect((await db.folders.get(folder.id))?.is_archived).toBe(true)
    expect(await db.contacts.count()).toBe(1)
    expect(await db.debts.count()).toBe(1)
    await archiveFolder(folder.id, false)
    expect((await db.folders.get(folder.id))?.is_archived).toBe(false)
  })

  it('refuse un nom vide', async () => {
    await expect(createFolder({ name: '  ', description: '', color: '#000000', icon: 'x' })).rejects.toThrow()
    const { folder } = await setup()
    await expect(updateFolder(folder.id, { name: '' })).rejects.toThrow()
  })
})

describe('dettes et remboursements', () => {
  it('calcule le total des articles et applique l’acompte (§5.1)', async () => {
    const { folder, contact } = await setup()
    const debt = await createDebt({
      folder_id: folder.id,
      contact_id: contact.id,
      description: '',
      due_date: null,
      notes: '',
      items: [
        { description: 'Ciment', quantity: 4, unit_price: 100_000 },
        { description: 'Fer', quantity: 1, unit_price: 100_000 },
      ],
      down_payment: 100_000,
    })
    expect(debt.total_amount).toBe(500_000)
    expect(debt.reference).toMatch(/^MD-\d{8}-[A-Z0-9]{4}$/)

    await addPayment({ debt_id: debt.id, amount: 150_000, payment_method: 'orange_money', reference: '', comment: '' })
    const details = await getDebtDetails(debt.id)
    expect(details?.summary.remaining).toBe(250_000)
    expect(details?.summary.status).toBe('partielle')
    expect(details?.items).toHaveLength(2)
    expect(details?.payments.map((p) => p.kind).sort()).toEqual(['acompte', 'remboursement'])
  })

  it('refuse un acompte supérieur au total', async () => {
    const { folder, contact } = await setup()
    await expect(
      createDebt({
        folder_id: folder.id,
        contact_id: contact.id,
        description: '',
        due_date: null,
        notes: '',
        items: [{ description: 'A', quantity: 1, unit_price: 1000 }],
        down_payment: 2000,
      }),
    ).rejects.toThrow(/dépasse/)
  })

  it('refuse une dette sans article', async () => {
    const { folder, contact } = await setup()
    await expect(
      createDebt({ folder_id: folder.id, contact_id: contact.id, description: '', due_date: null, notes: '', items: [], down_payment: 0 }),
    ).rejects.toThrow()
  })

  it('RG07 : refuse un remboursement supérieur au solde', async () => {
    const { folder, contact } = await setup()
    const debt = await createDebt({
      folder_id: folder.id,
      contact_id: contact.id,
      description: '',
      due_date: null,
      notes: '',
      items: [{ description: 'A', quantity: 1, unit_price: 1000 }],
      down_payment: 0,
    })
    await expect(
      addPayment({ debt_id: debt.id, amount: 1001, payment_method: 'especes', reference: '', comment: '' }),
    ).rejects.toThrow(/dépasse/)
    await addPayment({ debt_id: debt.id, amount: 1000, payment_method: 'especes', reference: '', comment: '' })
    expect((await getDebtDetails(debt.id))?.summary.status).toBe('payee')
  })

  it('annule un paiement de façon traçable, sans le supprimer', async () => {
    const { folder, contact } = await setup()
    const debt = await createDebt({
      folder_id: folder.id,
      contact_id: contact.id,
      description: '',
      due_date: null,
      notes: '',
      items: [{ description: 'A', quantity: 1, unit_price: 1000 }],
      down_payment: 0,
    })
    const p = await addPayment({ debt_id: debt.id, amount: 400, payment_method: 'especes', reference: '', comment: '' })
    await reversePayment(p.id, 'Erreur de montant')
    const details = await getDebtDetails(debt.id)
    expect(details?.payments).toHaveLength(1)
    expect(details?.summary.paid).toBe(0)
    const ev = details?.events.find((e) => e.event_type === 'payment_reversed')
    expect(ev?.related_event_id).toBe(p.id)
    expect(ev?.description).toContain('Erreur de montant')
    await expect(reversePayment(p.id, 'encore')).rejects.toThrow(/déjà/)
    await expect(reversePayment(p.id, '')).rejects.toThrow()
  })

  it('annule une dette avec justification obligatoire', async () => {
    const { folder, contact } = await setup()
    const debt = await createDebt({
      folder_id: folder.id,
      contact_id: contact.id,
      description: '',
      due_date: null,
      notes: '',
      items: [{ description: 'A', quantity: 1, unit_price: 1000 }],
      down_payment: 0,
    })
    await expect(cancelDebt(debt.id, ' ')).rejects.toThrow()
    await cancelDebt(debt.id, 'Marchandise retournée')
    const details = await getDebtDetails(debt.id)
    expect(details?.summary.status).toBe('annulee')
    await expect(
      addPayment({ debt_id: debt.id, amount: 10, payment_method: 'especes', reference: '', comment: '' }),
    ).rejects.toThrow(/annulée/)
  })
})

describe('isolation des comptes sur un même appareil (RG15)', () => {
  it('chaque compte a sa propre base locale', async () => {
    await createFolder({ name: 'Local', description: '', color: '#2563EB', icon: 'folder' })
    openOwnerDatabase('user-a')
    await Promise.all(db.tables.map((t) => t.clear()))
    expect(await db.folders.count()).toBe(0)
    const f = await createFolder({ name: 'Compte A', description: '', color: '#2563EB', icon: 'folder' })
    expect(f.owner_id).toBe('user-a')
    expect(currentOwnerId()).toBe('user-a')
    openOwnerDatabase('user-b')
    expect(await db.folders.count()).toBe(0)
    openOwnerDatabase(null)
    expect((await db.folders.toArray()).map((x) => x.name)).toEqual(['Local'])
  })
})
