import { and, eq, isNotNull, isNull } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { tournamentMatches, tournaments } from '../db/schema.ts'
import { tournamentHooks } from '../games/tournamentHooks.ts'

tournamentHooks.matchInfo = async (id) => {
  const [match] = await db
    .select({ a: tournamentMatches.aId, b: tournamentMatches.bId, cadence: tournaments.cadence })
    .from(tournamentMatches)
    .innerJoin(tournaments, eq(tournaments.id, tournamentMatches.tournamentId))
    .where(and(eq(tournamentMatches.id, id), isNull(tournamentMatches.winnerId), isNotNull(tournamentMatches.aId), isNotNull(tournamentMatches.bId)))
  return match && { players: [match.a!, match.b!], cadence: match.cadence }
}

tournamentHooks.matchWon = async (tx, id, winner, game) => {
  const [match] = await tx
    .update(tournamentMatches)
    .set({ winnerId: winner, gameId: game })
    .where(and(eq(tournamentMatches.id, id), isNull(tournamentMatches.winnerId)))
    .returning()
  if (!match) return
  const nextRound = and(eq(tournamentMatches.tournamentId, match.tournamentId), eq(tournamentMatches.round, match.round + 1), eq(tournamentMatches.slot, match.slot >> 1))
  const advanced = await tx
    .update(tournamentMatches)
    .set(match.slot % 2 === 0 ? { aId: winner } : { bId: winner })
    .where(nextRound)
    .returning({ id: tournamentMatches.id })
  if (!advanced.length) await tx.update(tournaments).set({ status: 'done', winnerId: winner }).where(eq(tournaments.id, match.tournamentId))
}
