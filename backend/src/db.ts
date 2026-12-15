import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage } from 'node:http'
import { and, eq, gt, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from './schema.ts'
import { sessions, users } from './schema.ts'

// PostgreSQL through Drizzle. With DATABASE_URL (docker-compose) it is the `db` service.
// Without it, an embedded Postgres (PGlite) keeps local dev and the tests free of any setup:
// DB_PATH names its folder, ":memory:" keeps nothing.
const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url))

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
  const path = process.env.DB_PATH ?? fileURLToPath(new URL('../pgdata', import.meta.url))
  const db = path === ':memory:' ? drizzle({ schema }) : drizzle(path, { schema })
  await migrate(db, { migrationsFolder })
  // Same query API as the node-postgres driver.
  return db as unknown as NodePgDatabase<typeof schema>
}

export const db = await open()
/** `db`, or the transaction a query has to be part of. */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db

/** Case-insensitive match on a text column, as the unique indexes on pseudo and email are. */
export const same = (column: typeof users.pseudo | typeof users.email, value: string) => sql`lower(${column}) = lower(${value})`

/** True when a write broke a unique constraint. Drizzle wraps the driver error. */
export const isDuplicate = (e: unknown) => ((e as { cause?: { code?: string } })?.cause?.code ?? (e as { code?: string })?.code) === '23505'

export type Player = { id: number; pseudo: string; elo: number }

function scryptAsync(password: string, salt: Buffer) {
  return new Promise<Buffer>((ok, ko) => scrypt(password, salt, 64, (e, key) => (e ? ko(e) : ok(key))))
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await scryptAsync(password, salt)).toString('hex')}`
}

export async function checkPassword(password: string, stored: string) {
  const [salt, key] = stored.split(':')
  return timingSafeEqual(await scryptAsync(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'))
}

// Same rules as frontend/src/lib/auth.tsx.
export const rules = {
  pseudo: (v: unknown) => typeof v === 'string' && /^[A-Za-z0-9_]{3,20}$/.test(v),
  email: (v: unknown) => typeof v === 'string' && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
  password: (v: unknown) => typeof v === 'string' && v.length >= 8 && v.length <= 128 && /\d/.test(v),
}

export const SESSION_MS = 7 * 24 * 3600 * 1000

export function sessionToken(req: IncomingMessage) {
  return /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1]
}

/** User id -> time of their last authenticated request, for the online status of friends. */
export const lastSeen = new Map<number, number>()

export async function sessionUser(req: IncomingMessage): Promise<Player | undefined> {
  const token = sessionToken(req)
  if (!token) return undefined
  const [user] = await db
    .select({ id: users.id, pseudo: users.pseudo, elo: users.elo })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, Date.now())))
  if (user) lastSeen.set(user.id, Date.now())
  return user
}

/** Public URL of an avatar file, or null for the default avatar. */
export const avatarUrl = (file: string | null) => (file ? `/api/avatars/${file}` : null)

export async function getPlayer(id: number, tx: Tx = db): Promise<Player> {
  const [p] = await tx.select({ id: users.id, pseudo: users.pseudo, elo: users.elo }).from(users).where(eq(users.id, id))
  return p
}

/** Profile, stats and last games of a user, as sent to the frontend. */
export async function profile(id: number) {
  const [user] = await db
    .select({ id: users.id, pseudo: users.pseudo, email: users.email, elo: users.elo, best: users.bestElo, avatar: users.avatar })
    .from(users)
    .where(eq(users.id, id))
  if (!user) return null
  const stats = await db.execute<{ games: number; draws: number; wins: number }>(sql`
    SELECT COUNT(*)::int AS games,
           (COUNT(*) FILTER (WHERE result = 'd'))::int AS draws,
           (COUNT(*) FILTER (WHERE (result = 'w' AND white_id = ${id}) OR (result = 'b' AND black_id = ${id})))::int AS wins
    FROM games WHERE ${id} IN (white_id, black_id)`)
  const history = await db.execute(sql`
    SELECT g.id, o.pseudo AS opponent, g.cadence, g.reason, g.ended_at AS date,
           CASE WHEN g.result = 'd' THEN 'draw'
                WHEN (g.result = 'w') = (g.white_id = ${id}) THEN 'win' ELSE 'loss' END AS result,
           CASE WHEN g.white_id = ${id} THEN g.white_delta ELSE g.black_delta END AS delta
    FROM games g JOIN users o ON o.id = CASE WHEN g.white_id = ${id} THEN g.black_id ELSE g.white_id END
    WHERE ${id} IN (g.white_id, g.black_id) ORDER BY g.id DESC LIMIT 10`)
  const s = stats.rows[0]
  const { best, avatar, ...rest } = user
  return { ...rest, avatar: avatarUrl(avatar), stats: { ...s, losses: s.games - s.wins - s.draws, best }, history: history.rows }
}
