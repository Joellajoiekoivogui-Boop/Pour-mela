/** Serveur PostgreSQL de test : PGlite + imitation Supabase + toutes les migrations. */
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(import.meta.dirname, '..')

export async function createTestServer(): Promise<PGlite> {
  const db = new PGlite()
  await db.exec(readFileSync(join(dir, 'tests/auth-stub.sql'), 'utf8'))
  for (const f of readdirSync(join(dir, 'migrations')).filter((x) => x.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(dir, 'migrations', f), 'utf8'))
  }
  return db
}

/** Exécute une requête comme un utilisateur connecté (ce que fait PostgREST avec le JWT). */
export async function queryAs<T = Record<string, unknown>>(db: PGlite, user: string, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role authenticated; set request.jwt.claim.sub = '${user}';`)
  try {
    return (await db.query<T>(sql, params)).rows
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub;')
  }
}

export async function createUser(db: PGlite, id: string, email: string) {
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, email])
}
