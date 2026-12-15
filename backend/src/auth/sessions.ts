import { randomBytes } from 'node:crypto'
import type { FastifyReply } from 'fastify'
import { and, eq, gt, ne } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, users } from '../db/schema.ts'
import type { Player } from '../users/players.ts'

const SESSION_MS = 7 * 24 * 3600 * 1000
// Set by docker-compose, where the reverse proxy serves HTTPS.
const SECURE = process.env.COOKIE_SECURE ? ' Secure;' : ''
const cookie = (token: string, maxAge: number) => `sid=${token}; HttpOnly;${SECURE} SameSite=Lax; Path=/; Max-Age=${maxAge}`

export const lastSeen = new Map<number, number>()

export const sessionToken = (cookies = '') => /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(cookies)?.[1]

export async function sessionUser(cookies?: string): Promise<Player | undefined> {
  const token = sessionToken(cookies)
  if (!token) return undefined
  const [user] = await db
    .select({ id: users.id, pseudo: users.pseudo, elo: users.elo })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, Date.now())))
  if (user) lastSeen.set(user.id, Date.now())
  return user
}

export async function openSession(reply: FastifyReply, userId: number) {
  const token = randomBytes(32).toString('hex')
  await db.insert(sessions).values({ token, userId, expiresAt: Date.now() + SESSION_MS })
  reply.header('Set-Cookie', cookie(token, SESSION_MS / 1000))
}

export async function closeSession(reply: FastifyReply, cookies?: string) {
  await db.delete(sessions).where(eq(sessions.token, sessionToken(cookies) ?? ''))
  reply.header('Set-Cookie', cookie('', 0))
}

export const closeOtherSessions = (userId: number, cookies?: string) =>
  db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.token, sessionToken(cookies) ?? '')))
