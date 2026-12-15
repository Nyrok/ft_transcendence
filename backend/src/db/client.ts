import { fileURLToPath } from 'node:url'
import { sql, type AnyColumn } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from './schema.ts'

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url))

// Without DATABASE_URL an embedded Postgres (PGlite) is used: DB_PATH is its folder, ":memory:" keeps nothing.
async function open(): Promise<NodePgDatabase<typeof schema>> {
  if (process.env.DATABASE_URL) {
    const { drizzle } = await import('drizzle-orm/node-postgres')
    const { migrate } = await import('drizzle-orm/node-postgres/migrator')
    const db = drizzle(process.env.DATABASE_URL, { schema })
    await migrate(db, { migrationsFolder })
    return db
  }
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')
  const path = process.env.DB_PATH ?? fileURLToPath(new URL('../../pgdata', import.meta.url))
  const db = path === ':memory:' ? drizzle({ schema }) : drizzle(path, { schema })
  await migrate(db, { migrationsFolder })
  return db as unknown as NodePgDatabase<typeof schema>
}

export const db = await open()
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db

export const sameText = (column: AnyColumn, value: string) => sql`lower(${column}) = lower(${value})`

export const isDuplicate = (e: unknown) => ((e as { cause?: { code?: string } })?.cause?.code ?? (e as { code?: string })?.code) === '23505'
