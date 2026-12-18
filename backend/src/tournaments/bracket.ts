import { eq } from 'drizzle-orm'
import { matchReady } from '../chat/notices.ts'
import type { Tx } from '../db/client.ts'
import { tournamentMatches, tournamentPlayers, tournaments } from '../db/schema.ts'
import type { Tournament } from './find.ts'

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

// Random pairings for round 1, empty matches for the rounds after.
export async function drawBracket(tx: Tx, tournament: Tournament) {
  const players = await tx.select({ id: tournamentPlayers.userId }).from(tournamentPlayers).where(eq(tournamentPlayers.tournamentId, tournament.id))
  const ids = shuffle(players.map((player) => player.id))
  const matches = []
  for (let round = 1, count = tournament.size / 2; count >= 1; round++, count /= 2)
    for (let slot = 0; slot < count; slot++)
      matches.push({ tournamentId: tournament.id, round, slot, aId: round === 1 ? ids[2 * slot] : null, bId: round === 1 ? ids[2 * slot + 1] : null })
  await tx.insert(tournamentMatches).values(matches)
  for (const match of matches) if (match.aId && match.bId) await matchReady(tx, match.aId, match.bId, tournament)
  await tx.update(tournaments).set({ status: 'running' }).where(eq(tournaments.id, tournament.id))
}
