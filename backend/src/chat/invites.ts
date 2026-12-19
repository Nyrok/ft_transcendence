import { and, eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { messages } from '../db/schema.ts'
import { isCadence } from '../games/cadences.ts'
import { challengeHooks } from '../games/challengeHooks.ts'
import { badRequest } from '../http/errors.ts'
import { assertCanWrite } from './blocks.ts'
import { post } from './messages.ts'

const PLAYED = 'played'

// An invitation is a message that carries a cadence. Its id is what both players ask the game server for.
export async function invite(me: number, other: number, cadence: unknown) {
  if (!isCadence(cadence)) throw badRequest('Cadence inconnue')
  await assertCanWrite(me, other)
  await post(me, other, 'Invitation à jouer', 'invite', cadence)
}

const pending = (id: number) => and(eq(messages.id, id), eq(messages.kind, 'invite'))

challengeHooks.info = async (id) => {
  const [invitation] = await db.select().from(messages).where(pending(id))
  if (!invitation || !invitation.data || invitation.data === PLAYED) return undefined
  return { players: [invitation.senderId, invitation.recipientId], cadence: invitation.data }
}

// An invitation is good for one game.
challengeHooks.started = async (id) => {
  await db.update(messages).set({ data: PLAYED }).where(pending(id))
}
