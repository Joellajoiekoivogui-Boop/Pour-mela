/**
 * Tests du schéma Supabase (migrations + RLS) sur PostgreSQL embarqué (PGlite).
 * L'environnement Supabase (schéma auth, rôles anon/authenticated) est imité par auth-stub.sql.
 */
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

const dir = join(import.meta.dirname, '..')
const stub = readFileSync(join(dir, 'tests/auth-stub.sql'), 'utf8')
const migrations = readdirSync(join(dir, 'migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(join(dir, 'migrations', f), 'utf8'))

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
let db: PGlite

beforeEach(async () => {
  db = new PGlite()
  await db.exec(stub)
  for (const m of migrations) await db.exec(m)
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${A}', 'a@example.com', '{"full_name":"Aïssatou","phone":"620000001"}'),
      ('${B}', 'b@example.com', '{}');
  `)
})

/** Exécute du SQL en tant qu'utilisateur connecté (comme PostgREST le fait avec le JWT). */
async function as<T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = []) {
  await db.exec(user ? `set role authenticated; set request.jwt.claim.sub = '${user}';` : `set role anon; set request.jwt.claim.sub = '';`)
  try {
    return (await db.query<T>(sql, params)).rows
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub;')
  }
}

const uuid = () => crypto.randomUUID()

async function seed(owner = A) {
  const folder = uuid(), contact = uuid(), debt = uuid()
  await as(owner, `insert into folders (id, owner_id, name) values ($1, $2, 'Boutique')`, [folder, owner])
  await as(owner, `insert into contacts (id, owner_id, folder_id, full_name) values ($1, $2, $3, 'Mamadou')`, [contact, owner, folder])
  await db.exec('begin')
  await db.exec(`set local role authenticated; set local request.jwt.claim.sub = '${owner}';`)
  await db.query(`insert into debts (id, owner_id, folder_id, contact_id, reference, total_amount) values ($1, $2, $3, $4, $5, 500000)`, [debt, owner, folder, contact, 'MD-' + debt.slice(0, 8)])
  await db.query(`insert into debt_items (id, owner_id, debt_id, description, quantity, unit_price, line_total) values ($1, $2, $3, 'Ciment', 5, 100000, 500000)`, [uuid(), owner, debt])
  await db.exec('commit')
  return { folder, contact, debt }
}

const pay = (owner: string, debt: string, amount: number, id = uuid()) =>
  as(owner, `insert into payments (id, owner_id, debt_id, amount) values ($1, $2, $3, $4)`, [id, owner, debt, amount])

describe('profils', () => {
  it('crée le profil à l’inscription avec les métadonnées', async () => {
    const rows = await as(A, 'select full_name, phone, email from profiles')
    expect(rows).toEqual([{ full_name: 'Aïssatou', phone: '620000001', email: 'a@example.com' }])
  })
})

describe('RLS : chaque utilisateur ne voit que ses données (RG01, RG15)', () => {
  it('B ne voit pas les dossiers, dettes ni paiements de A', async () => {
    const { debt } = await seed(A)
    await pay(A, debt, 1000)
    for (const t of ['profiles', 'folders', 'contacts', 'debts', 'debt_items', 'payments', 'debt_events', 'debt_balances']) {
      const rows = await as(B, `select * from ${t}`)
      expect(rows, t).toHaveLength(t === 'profiles' ? 1 : 0)
    }
  })
  it('un visiteur non connecté ne voit rien', async () => {
    await seed(A)
    await expect(as(null, 'select * from debts')).rejects.toThrow(/permission denied/)
  })
  it('B ne peut pas écrire au nom de A', async () => {
    await expect(as(B, `insert into folders (owner_id, name) values ($1, 'Pirate')`, [A])).rejects.toThrow(/row-level security/)
  })
  it('B ne peut pas rattacher un contact au dossier de A', async () => {
    const { folder } = await seed(A)
    await expect(as(B, `insert into contacts (owner_id, folder_id, full_name) values ($1, $2, 'X')`, [B, folder])).rejects.toThrow()
  })
  it('B ne peut pas modifier les données de A', async () => {
    const { folder } = await seed(A)
    await as(B, `update folders set name = 'pirate' where id = $1`, [folder])
    expect((await as(A, 'select name from folders'))[0].name).toBe('Boutique')
  })
})

describe('contraintes des montants', () => {
  it('refuse un article dont le total ne vaut pas quantité × prix', async () => {
    const { debt } = await seed(A)
    await expect(
      as(A, `insert into debt_items (owner_id, debt_id, description, quantity, unit_price, line_total) values ($1, $2, 'X', 2, 10, 25)`, [A, debt]),
    ).rejects.toThrow()
  })
  it('refuse une dette dont le total ne correspond pas aux articles', async () => {
    const { folder, contact } = await seed(A)
    const debt = uuid()
    await db.exec('begin')
    await db.exec(`set local role authenticated; set local request.jwt.claim.sub = '${A}';`)
    await db.query(`insert into debts (id, owner_id, folder_id, contact_id, reference, total_amount) values ($1, $2, $3, $4, 'MD-X', 500)`, [debt, A, folder, contact])
    await db.query(`insert into debt_items (owner_id, debt_id, description, quantity, unit_price, line_total) values ($1, $2, 'X', 4, 100, 400)`, [A, debt])
    await expect(db.exec('commit')).rejects.toThrow(/articles/)
  })
  it('refuse les montants négatifs ou nuls', async () => {
    const { debt } = await seed(A)
    await expect(pay(A, debt, 0)).rejects.toThrow()
    await expect(pay(A, debt, -5)).rejects.toThrow()
  })
  it('référence unique par propriétaire', async () => {
    const { folder, contact } = await seed(A)
    const ref = (await as<{ reference: string }>(A, 'select reference from debts'))[0].reference
    await expect(
      as(A, `insert into debts (owner_id, folder_id, contact_id, reference, total_amount) values ($1, $2, $3, $4, 0)`, [A, folder, contact, ref]),
    ).rejects.toThrow(/duplicate|unique/)
  })
})

describe('remboursements', () => {
  it('calcule le solde (§5.1) dans la vue debt_balances', async () => {
    const { debt } = await seed(A)
    await pay(A, debt, 100000)
    await pay(A, debt, 150000)
    const [b] = await as(A, 'select total_amount, paid_amount, remaining_amount, status from debt_balances where debt_id = $1', [debt])
    expect(b).toEqual({ total_amount: 500000, paid_amount: 250000, remaining_amount: 250000, status: 'partielle' })
  })
  it('RG07 : refuse un paiement supérieur au solde', async () => {
    const { debt } = await seed(A)
    await pay(A, debt, 400000)
    await expect(pay(A, debt, 100001)).rejects.toThrow(/solde/)
    await pay(A, debt, 100000)
    expect((await as(A, 'select status from debt_balances'))[0].status).toBe('payee')
  })
  it('un paiement est immuable : ni modification ni suppression', async () => {
    const { debt } = await seed(A)
    const id = uuid()
    await pay(A, debt, 1000, id)
    // Bloqué deux fois : droit UPDATE retiré à l'utilisateur, et déclencheur pour tous les rôles.
    await expect(as(A, `update payments set amount = 1 where id = $1`, [id])).rejects.toThrow(/permission denied/)
    await expect(db.query(`update payments set amount = 1 where id = $1`, [id])).rejects.toThrow(/immuables/)
    await expect(db.query(`delete from payments where id = $1`, [id])).rejects.toThrow(/immuables/)
  })
  it('synchronisation idempotente : renvoyer le même paiement ne crée pas de doublon', async () => {
    const { debt } = await seed(A)
    const id = uuid()
    await pay(A, debt, 1000, id)
    await as(A, `insert into payments (id, owner_id, debt_id, amount) values ($1, $2, $3, 1000) on conflict (id) do nothing`, [id, A, debt])
    expect(await as(A, 'select * from payments')).toHaveLength(1)
  })
  it('annulation traçable : le paiement reste mais ne compte plus, une seule fois', async () => {
    const { debt } = await seed(A)
    const id = uuid()
    await pay(A, debt, 200000, id)
    const ev = `insert into debt_events (owner_id, debt_id, event_type, amount, description, related_event_id) values ($1, $2, 'payment_reversed', -200000, 'Erreur', $3)`
    await as(A, ev, [A, debt, id])
    expect(await as(A, 'select * from payments')).toHaveLength(1)
    expect((await as(A, 'select paid_amount from debt_balances'))[0].paid_amount).toBe(0)
    await expect(as(A, ev, [A, debt, id])).rejects.toThrow(/duplicate|unique/)
  })
})

describe('dettes', () => {
  it('le montant est figé, les informations non financières sont modifiables', async () => {
    const { debt } = await seed(A)
    await expect(as(A, `update debts set total_amount = 1 where id = $1`, [debt])).rejects.toThrow(/montant/)
    await as(A, `update debts set description = 'Livraison' where id = $1`, [debt])
    expect((await as(A, 'select description from debts'))[0].description).toBe('Livraison')
  })
  it('une dette annulée exige un motif et refuse les paiements', async () => {
    const { debt } = await seed(A)
    await expect(as(A, `update debts set cancelled_at = now() where id = $1`, [debt])).rejects.toThrow()
    await as(A, `update debts set cancelled_at = now(), cancel_reason = 'Retour' where id = $1`, [debt])
    await expect(pay(A, debt, 10)).rejects.toThrow(/annulée/)
    expect((await as(A, 'select status from debt_balances'))[0].status).toBe('annulee')
  })
  it('l’annulation est définitive', async () => {
    const { debt } = await seed(A)
    await as(A, `update debts set cancelled_at = now(), cancel_reason = 'Retour' where id = $1`, [debt])
    await expect(as(A, `update debts set cancelled_at = null, cancel_reason = '' where id = $1`, [debt])).rejects.toThrow()
  })
  it('en retard le lendemain de l’échéance', async () => {
    const { debt } = await seed(A)
    await as(A, `update debts set due_date = current_date - 1 where id = $1`, [debt])
    expect((await as(A, 'select status from debt_balances'))[0].status).toBe('en_retard')
  })
  it('les utilisateurs ne peuvent rien supprimer (RG13)', async () => {
    const { folder } = await seed(A)
    await expect(as(A, `delete from folders where id = $1`, [folder])).rejects.toThrow(/permission denied/)
    await expect(as(A, `delete from debts`)).rejects.toThrow(/permission denied/)
    expect(await as(A, 'select * from folders')).toHaveLength(1)
    expect(await as(A, 'select * from debts')).toHaveLength(1)
  })
})

describe('liens de partage', () => {
  it('ne stocke qu’une empreinte du jeton et reste privé', async () => {
    const { debt } = await seed(A)
    await as(A, `insert into share_links (owner_id, resource_type, resource_id, token_hash, expires_at) values ($1, 'debt', $2, $3, now() + interval '7 days')`, [A, debt, 'a'.repeat(64)])
    expect(await as(B, 'select * from share_links')).toHaveLength(0)
    await expect(
      as(A, `insert into share_links (owner_id, resource_type, resource_id, token_hash, expires_at) values ($1, 'debt', $2, 'court', now())`, [A, debt]),
    ).rejects.toThrow()
  })
})

describe('suppression du compte', () => {
  it('supprimer l’utilisateur (administration) efface toutes ses données', async () => {
    const { debt } = await seed(A)
    await pay(A, debt, 1000)
    await db.query(`delete from auth.users where id = $1`, [A])
    expect((await db.query(`select count(*)::int as n from profiles where id = $1`, [B])).rows[0]).toEqual({ n: 1 })
    for (const t of ['profiles', 'folders', 'contacts', 'debts', 'debt_items', 'payments', 'debt_events']) {
      const col = t === 'profiles' ? 'id' : 'owner_id'
      expect((await db.query(`select count(*)::int as n from ${t} where ${col} = $1`, [A])).rows[0], t).toEqual({ n: 0 })
    }
  })
})
