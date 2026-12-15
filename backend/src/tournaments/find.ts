import { eq } from 'drizzle-orm'
import type { Tx } from '../db/client.ts'
import { tournaments } from '../db/schema.ts'

export type Tournament = typeof tournaments.$inferSelect

// `lock` holds the row until the transaction ends, so two players cannot take the last seat together.
export async function findTournament(tx: Tx, id: unknown, lock = false): Promise<Tournament | undefined> {
  if (typeof id !== 'number' || !Number.isInteger(id)) return undefined
  const query = tx.select().from(tournaments).where(eq(tournaments.id, id))
  return (await (lock ? query.for('update') : query))[0]
}
