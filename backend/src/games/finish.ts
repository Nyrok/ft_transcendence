import { eq, sql } from 'drizzle-orm'
import { notifyAnalyticsUpdate } from '../data/events.ts'
import { gameFinished } from '../chat/notices.ts'
import { db } from '../db/client.ts'
import { games, users } from '../db/schema.ts'
import { getPlayer } from '../users/players.ts'
import { eloDelta } from './elo.ts'
import type { Game, Result } from './game.ts'
import { active, send, watching } from './registry.ts'
import { tournamentHooks } from './tournamentHooks.ts'

export function finish(game: Game, result: Result, reason: string) {
  const { w, b } = game.players
  if (active.get(w.id) !== game) return
  clearTimeout(game.timer)
  active.delete(w.id)
  active.delete(b.id)
  // Watchers get the result at once: it does not depend on what is saved.
  for (const id of game.watchers) {
    send(id, { t: 'end', winner: result, reason })
    watching.delete(id)
  }
  record(game, result, reason).catch(console.error)
}

async function record(game: Game, result: Result, reason: string) {
  const { w, b } = game.players
  const elo = await db.transaction(async (tx) => {
    const [white, black] = [await getPlayer(w.id, tx), await getPlayer(b.id, tx)]
    const delta = eloDelta(white.elo, black.elo, result)
    const [saved] = await tx
      .insert(games)
      .values({ whiteId: w.id, blackId: b.id, cadence: game.cadence, result, reason, moves: game.chess.history().join(' '), whiteDelta: delta, blackDelta: -delta })
      .returning({ id: games.id })
    for (const [id, change] of [[w.id, delta], [b.id, -delta]])
      await tx.update(users).set({ elo: sql`${users.elo} + ${change}`, bestElo: sql`GREATEST(${users.bestElo}, ${users.elo} + ${change})` }).where(eq(users.id, id))
    // A drawn tournament game decides nothing: the match is played again.
    if (game.match !== undefined && result !== 'd') await tournamentHooks.matchWon?.(tx, game.match, game.players[result].id, saved.id)
    return { w: { delta, now: white.elo + delta }, b: { delta: -delta, now: black.elo - delta } }
  })

  notifyAnalyticsUpdate([w.id, b.id], 'game_finished')
  gameFinished(w, b, result, reason).catch(console.error)

  for (const side of ['w', 'b'] as const)
    send(game.players[side].id, {
      t: 'end',
      result: result === 'd' ? 'draw' : result === side ? 'win' : 'loss',
      reason,
      delta: elo[side].delta,
      elo: elo[side].now,
    })
}
