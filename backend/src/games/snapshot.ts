import { liveClock } from './clock.ts'
import { other, sideOf, type Game } from './game.ts'
import { isConnected, send } from './registry.ts'

export function snapshot(game: Game, userId: number) {
  const color = sideOf(game, userId)
  return {
    t: 'game',
    color,
    cadence: game.cadence,
    white: game.players.w,
    black: game.players.b,
    moves: game.chess.history(),
    clock: liveClock(game),
    chat: game.chat,
    drawOffer: game.drawOffer === other(color),
    opponentOnline: isConnected(game.players[other(color)].id),
  }
}

export const sendSnapshot = (game: Game) => [game.players.w.id, game.players.b.id].forEach((id) => send(id, snapshot(game, id)))
