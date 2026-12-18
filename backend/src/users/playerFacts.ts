import { sql } from 'drizzle-orm'
import { db } from '../db/client.ts'

export type PlayerFacts = {
  games: number
  wins: number
  draws: number
  bestStreak: number
  mates: number
  quickMates: number
  bestElo: number
  tournamentsWon: number
  friends: number
  coachWins: number
}

const QUICK_MATE_MOVES = 20

type GameRow = { won: boolean; draw: boolean; reason: string; plies: number }

function bestStreak(games: GameRow[]) {
  let [best, current] = [0, 0]
  for (const game of games) {
    current = game.won ? current + 1 : 0
    best = Math.max(best, current)
  }
  return best
}

// Everything achievements and levels are worked out from, read in one place.
export async function playerFacts(id: number): Promise<PlayerFacts> {
  const { rows: games } = await db.execute<GameRow>(sql`
    SELECT result = 'd' AS draw,
           result <> 'd' AND (result = 'w') = (white_id = ${id}) AS won,
           reason,
           array_length(string_to_array(moves, ' '), 1) AS plies
    FROM games WHERE ${id} IN (white_id, black_id) ORDER BY id`)
  const { rows } = await db.execute<Pick<PlayerFacts, 'bestElo' | 'tournamentsWon' | 'friends' | 'coachWins'>>(sql`
    SELECT (SELECT best_elo FROM users WHERE id = ${id}) AS "bestElo",
           (SELECT COUNT(*)::int FROM tournaments WHERE winner_id = ${id}) AS "tournamentsWon",
           (SELECT COUNT(*)::int FROM friendships WHERE status = 'accepted' AND ${id} IN (requester_id, addressee_id)) AS friends,
           (SELECT COUNT(*)::int FROM ai_games WHERE user_id = ${id} AND result = 'win') AS "coachWins"`)
  const mates = games.filter((game) => game.won && game.reason === 'checkmate')
  return {
    games: games.length,
    wins: games.filter((game) => game.won).length,
    draws: games.filter((game) => game.draw).length,
    bestStreak: bestStreak(games),
    mates: mates.length,
    quickMates: mates.filter((game) => Math.ceil(game.plies / 2) <= QUICK_MATE_MOVES).length,
    ...rows[0],
  }
}
