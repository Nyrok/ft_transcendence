import type { Square } from 'chess.js'
import { CADENCES } from './cadences.ts'
import { armFlag, hasFlagged } from './clock.ts'
import { finish } from './finish.ts'
import { other, type Game, type Side } from './game.ts'
import { broadcast, send } from './registry.ts'

type MoveMessage = { from?: unknown; to?: unknown; promotion?: unknown }

export function move(game: Game, side: Side, message: MoveMessage) {
  if (game.chess.turn() !== side) return
  const now = Date.now()
  if (hasFlagged(game, now)) return finish(game, other(side), 'time')
  try {
    game.chess.move({ from: message.from as Square, to: message.to as Square, promotion: typeof message.promotion === 'string' ? message.promotion : undefined })
  } catch {
    return send(game.players[side].id, { t: 'error', message: 'Coup illégal' })
  }
  if (game.chess.history().length > 1) game.clock[side] -= now - game.since
  game.clock[side] += CADENCES[game.cadence][1] * 1000
  game.since = now
  game.drawOffer = undefined
  broadcast(game, { t: 'move', san: game.chess.history().at(-1), clock: { ...game.clock } })

  if (game.chess.isCheckmate()) return finish(game, side, 'checkmate')
  const draw = drawReason(game)
  if (draw) return finish(game, 'd', draw)
  armFlag(game)
}

function drawReason({ chess }: Game) {
  if (chess.isStalemate()) return 'stalemate'
  if (chess.isThreefoldRepetition()) return 'repetition'
  if (chess.isInsufficientMaterial()) return 'material'
  if (chess.isDraw()) return 'fifty'
}
