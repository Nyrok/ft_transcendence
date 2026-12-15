import type { Chess, Color } from 'chess.js'
import { reasonLabel } from './labels'
import { otherColor, sideName, type End } from './session'

function drawReason(game: Chess) {
  if (game.isStalemate()) return reasonLabel.stalemate
  if (game.isThreefoldRepetition()) return reasonLabel.repetition
  if (game.isInsufficientMaterial()) return reasonLabel.material
  return reasonLabel.fifty
}

// `player` is null when the user only watches.
export function endByRules(game: Chess, player: Color | null): End | null {
  if (game.isCheckmate()) {
    const winner = otherColor(game.turn())
    if (!player) return { result: null, title: reasonLabel.checkmate, text: `Victoire des ${sideName(winner)}` }
    return winner === player ? won(reasonLabel.checkmate) : lost(reasonLabel.checkmate)
  }
  if (game.isDraw()) return { result: player ? 'draw' : null, title: 'Nulle', text: drawReason(game) }
  return null
}

export const won = (text: string, flagged?: Color): End => ({ result: 'win', title: 'Victoire', text, flagged })
export const lost = (text: string, flagged?: Color): End => ({ result: 'loss', title: 'Défaite', text, flagged })
