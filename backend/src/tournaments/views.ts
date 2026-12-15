import { eq, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { tournamentMatches, tournamentPlayers, users } from '../db/schema.ts'
import { avatarUrl } from '../users/avatarFiles.ts'
import type { Tournament } from './find.ts'

export async function tournamentList(me: number) {
  const { rows } = await db.execute(sql`
    SELECT t.id, t.name, t.cadence, t.size, t.status, w.pseudo AS winner,
           (SELECT COUNT(*) FROM tournament_players p WHERE p.tournament_id = t.id)::int AS players,
           EXISTS (SELECT 1 FROM tournament_players p WHERE p.tournament_id = t.id AND p.user_id = ${me}) AS joined
    FROM tournaments t LEFT JOIN users w ON w.id = t.winner_id
    ORDER BY CASE t.status WHEN 'running' THEN 0 WHEN 'open' THEN 1 ELSE 2 END, t.id DESC LIMIT 50`)
  return rows
}

export async function tournamentDetail(tournament: Tournament, me: number) {
  const players = await db
    .select({ id: users.id, pseudo: users.pseudo, elo: users.elo, avatar: users.avatar })
    .from(tournamentPlayers)
    .innerJoin(users, eq(users.id, tournamentPlayers.userId))
    .where(eq(tournamentPlayers.tournamentId, tournament.id))
    .orderBy(sql`${users.elo} DESC`, users.pseudo)
  const matches = await db.select().from(tournamentMatches).where(eq(tournamentMatches.tournamentId, tournament.id)).orderBy(tournamentMatches.round, tournamentMatches.slot)
  const [creator] = await db.select({ pseudo: users.pseudo }).from(users).where(eq(users.id, tournament.creatorId))
  const pseudo = (id: number | null) => players.find((player) => player.id === id)?.pseudo ?? null

  return {
    id: tournament.id,
    name: tournament.name,
    cadence: tournament.cadence,
    size: tournament.size,
    status: tournament.status,
    creator: creator.pseudo,
    winner: pseudo(tournament.winnerId),
    joined: players.some((player) => player.id === me),
    players: players.map((player) => ({ pseudo: player.pseudo, elo: player.elo, avatar: avatarUrl(player.avatar) })),
    matches: matches.map((match) => ({
      id: match.id,
      round: match.round,
      slot: match.slot,
      a: pseudo(match.aId),
      b: pseudo(match.bId),
      winner: pseudo(match.winnerId),
      mine: match.winnerId === null && match.aId !== null && match.bId !== null && (match.aId === me || match.bId === me),
    })),
  }
}
