import { liveClock } from './clock.ts'
import { other, sideOf, type Game } from './game.ts'
import { isConnected, send } from './registry.ts'

// `color` is null for someone watching the game.
export function snapshot(game: Game, userId: number) {
  const color = game.watchers.has(userId) ? null : sideOf(game, userId)
  return {
    t: 'game',
    id: game.id,
    color,
    cadence: game.cadence,
    white: game.players.w,
    black: game.players.b,
    moves: game.chess.history(),
    clock: liveClock(game),
    chat: game.chat,
    drawOffer: color !== null && game.drawOffer === other(color),
    opponentOnline: color === null || isConnected(game.players[other(color)].id),
  }
}

export const sendSnapshot = (game: Game) => [game.players.w.id, game.players.b.id].forEach((id) => send(id, snapshot(game, id)))
