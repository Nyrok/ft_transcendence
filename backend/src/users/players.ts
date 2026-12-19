import { and, eq, isNull } from 'drizzle-orm'
import { check } from '../auth/rules.ts'
import { db, sameText, type Tx } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { badRequest, notFound } from '../http/errors.ts'

export type Player = { id: number; pseudo: string; elo: number }

export async function emailOf(id: number) {
  const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, id))
  return user.email
}

export async function getPlayer(id: number, tx: Tx = db): Promise<Player> {
  const [player] = await tx.select({ id: users.id, pseudo: users.pseudo, elo: users.elo }).from(users).where(eq(users.id, id))
  return player
}

export async function findPlayer(pseudo: string) {
  check({ pseudo })
  const [player] = await db.select({ id: users.id }).from(users).where(and(sameText(users.pseudo, pseudo), isNull(users.deletedAt)))
  if (!player) throw notFound('Aucun joueur avec ce pseudo')
  return player.id
}

// Another player than the one asking: friends and messages are never with yourself.
export async function otherPlayer(me: number, pseudo: string, selfError: string) {
  const id = await findPlayer(pseudo)
  if (id === me) throw badRequest(selfError)
  return id
}
