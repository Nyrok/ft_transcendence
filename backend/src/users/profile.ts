import { eq, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { achievements } from './achievements.ts'
import { avatarUrl } from './avatarFiles.ts'
import { playerFacts } from './playerFacts.ts'
import { progression } from './progression.ts'

export async function profile(id: number) {
  const [user] = await db
    .select({ id: users.id, pseudo: users.pseudo, email: users.email, elo: users.elo, best: users.bestElo, avatar: users.avatar })
    .from(users)
    .where(eq(users.id, id))
  if (!user) return null
  const { best, avatar, ...rest } = user
  const [stats, history] = [await gameStats(id), await lastGames(id)]
  return { ...rest, avatar: avatarUrl(avatar), stats: { ...stats, losses: stats.games - stats.wins - stats.draws, best }, history, ...(await rewards(id)) }
}

export async function rewards(id: number) {
  const facts = await playerFacts(id)
  return { progression: progression(facts), achievements: achievements(facts) }
}

export async function gameStats(id: number) {
  const { rows } = await db.execute<{ games: number; draws: number; wins: number }>(sql`
    SELECT COUNT(*)::int AS games,
           (COUNT(*) FILTER (WHERE result = 'd'))::int AS draws,
           (COUNT(*) FILTER (WHERE (result = 'w' AND white_id = ${id}) OR (result = 'b' AND black_id = ${id})))::int AS wins
    FROM games WHERE ${id} IN (white_id, black_id)`)
  return rows[0]
}

export async function lastGames(id: number) {
  const { rows } = await db.execute(sql`
    SELECT g.id, o.pseudo AS opponent, g.cadence, g.reason, g.ended_at AS date,
           CASE WHEN g.result = 'd' THEN 'draw'
                WHEN (g.result = 'w') = (g.white_id = ${id}) THEN 'win' ELSE 'loss' END AS result,
           CASE WHEN g.white_id = ${id} THEN g.white_delta ELSE g.black_delta END AS delta
    FROM games g JOIN users o ON o.id = CASE WHEN g.white_id = ${id} THEN g.black_id ELSE g.white_id END
    WHERE ${id} IN (g.white_id, g.black_id) ORDER BY g.id DESC LIMIT 10`)
  return rows
}
