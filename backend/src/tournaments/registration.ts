import { and, eq, sql } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { tournamentPlayers, tournaments } from '../db/schema.ts'
import { conflict, notFound } from '../http/errors.ts'
import { drawBracket } from './bracket.ts'
import { findTournament, type Tournament } from './find.ts'

export async function join(tx: Tx, tournament: Tournament, userId: number) {
  await tx.insert(tournamentPlayers).values({ tournamentId: tournament.id, userId }).onConflictDoNothing()
  const [{ count }] = await tx.select({ count: sql<number>`COUNT(*)::int` }).from(tournamentPlayers).where(eq(tournamentPlayers.tournamentId, tournament.id))
  if (count === tournament.size) await drawBracket(tx, tournament)
}

export async function leave(tx: Tx, tournament: Tournament, userId: number) {
  await tx.delete(tournamentPlayers).where(and(eq(tournamentPlayers.tournamentId, tournament.id), eq(tournamentPlayers.userId, userId)))
  const empty = sql`NOT EXISTS (SELECT 1 FROM tournament_players p WHERE p.tournament_id = ${tournament.id})`
  await tx.delete(tournaments).where(and(eq(tournaments.id, tournament.id), empty))
}

export const whileOpen = (id: number, userId: number, action: typeof join) =>
  db.transaction(async (tx) => {
    const tournament = await findTournament(tx, id, true)
    if (!tournament) throw notFound('Tournoi introuvable')
    if (tournament.status !== 'open') throw conflict('Les inscriptions sont closes')
    await action(tx, tournament, userId)
  })

export const create = (name: string, cadence: string, size: number, creatorId: number) =>
  db.transaction(async (tx) => {
    const [tournament] = await tx.insert(tournaments).values({ name, cadence, size, creatorId }).returning()
    await join(tx, tournament, creatorId)
    return tournament
  })
