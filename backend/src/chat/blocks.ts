import { and, eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { blocks } from '../db/schema.ts'
import { forbidden } from '../http/errors.ts'

const pair = (blocker: number, blocked: number) => and(eq(blocks.blockerId, blocker), eq(blocks.blockedId, blocked))

export const hasBlocked = async (blocker: number, blocked: number) => (await db.select().from(blocks).where(pair(blocker, blocked))).length > 0

export const block = (me: number, other: number) => db.insert(blocks).values({ blockerId: me, blockedId: other }).onConflictDoNothing()

export const unblock = (me: number, other: number) => db.delete(blocks).where(pair(me, other))

export async function assertCanWrite(me: number, other: number) {
  if (await hasBlocked(me, other)) throw forbidden('Vous avez bloqué ce joueur')
  if (await hasBlocked(other, me)) throw forbidden('Ce joueur ne reçoit pas vos messages')
}
