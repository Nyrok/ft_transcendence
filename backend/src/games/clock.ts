import { other, type Game } from './game.ts'
import { finish } from './finish.ts'

// A side's clock only runs from its first move on.
const isRunning = (game: Game) => game.chess.history().length > 0

export function liveClock(game: Game) {
  const clock = { ...game.clock }
  const side = game.chess.turn()
  if (isRunning(game)) clock[side] = Math.max(0, clock[side] - (Date.now() - game.since))
  return clock
}

export const hasFlagged = (game: Game, now: number) => isRunning(game) && now - game.since >= game.clock[game.chess.turn()]

export function armFlag(game: Game) {
  clearTimeout(game.timer)
  if (!isRunning(game)) return
  const side = game.chess.turn()
  // TODO: the flag always loses, even against a lone king (FIDE says draw there).
  game.timer = setTimeout(() => finish(game, other(side), 'time'), game.clock[side])
}
