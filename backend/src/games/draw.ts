import { finish } from './finish.ts'
import { other, type Game, type Side } from './game.ts'
import { send } from './registry.ts'

// Offering a draw to someone who just offered one accepts it.
export function offerDraw(game: Game, side: Side) {
  if (game.drawOffer === other(side)) return finish(game, 'd', 'agreement')
  if (game.drawOffer === side) return
  game.drawOffer = side
  send(game.players[other(side)].id, { t: 'draw' })
}
