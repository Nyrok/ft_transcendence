import { and, eq, or, sql } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { friendships } from '../db/schema.ts'
import { conflict, notFound } from '../http/errors.ts'

const from = (a: number, b: number) => and(eq(friendships.requesterId, a), eq(friendships.addresseeId, b))

const link = async (tx: Tx, a: number, b: number) => (await tx.select({ status: friendships.status }).from(friendships).where(from(a, b)))[0]

// Asking someone who already asked you accepts their request.
export const request = (me: number, other: number) =>
  db.transaction(async (tx) => {
    // One request at a time per pair, so two crossed requests cannot both be inserted.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${Math.min(me, other)}, ${Math.max(me, other)})`)
    const sent = await link(tx, me, other)
    if (sent) throw conflict(sent.status === 'accepted' ? 'Déjà dans vos amis' : 'Demande déjà envoyée')
    const received = await link(tx, other, me)
    if (received?.status === 'accepted') throw conflict('Déjà dans vos amis')
    if (received) await tx.update(friendships).set({ status: 'accepted' }).where(from(other, me))
    else await tx.insert(friendships).values({ requesterId: me, addresseeId: other })
  })

export async function accept(me: number, other: number) {
  const accepted = await db
    .update(friendships)
    .set({ status: 'accepted' })
    .where(and(from(other, me), eq(friendships.status, 'pending')))
    .returning({ id: friendships.requesterId })
  if (!accepted.length) throw notFound('Aucune demande de ce joueur')
}

// Removes a friend, declines a request received or cancels a request sent.
export async function remove(me: number, other: number) {
  const removed = await db
    .delete(friendships)
    .where(or(from(me, other), from(other, me)))
    .returning({ id: friendships.requesterId })
  if (!removed.length) throw notFound('Ce joueur n’est pas dans vos amis')
}
