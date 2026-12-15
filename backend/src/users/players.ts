import { eq } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { users } from '../db/schema.ts'

export type Player = { id: number; pseudo: string; elo: number }

export async function getPlayer(id: number, tx: Tx = db): Promise<Player> {
  const [player] = await tx.select({ id: users.id, pseudo: users.pseudo, elo: users.elo }).from(users).where(eq(users.id, id))
  return player
}
