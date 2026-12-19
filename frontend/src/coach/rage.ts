import type { Color, Move } from 'chess.js'
import type { Review } from '../review/classify'

// Blunders before the coach burns the board. Below that it stops smiling, then looms.
export const RAMPAGE = 1
export const FURY = 3 // the face it makes while burning the board

export const blunders = (history: Move[], reviews: Review[], player: Color) =>
  reviews.filter((review, i) => review.rating === 'blunder' && history[i].color === player).length

type Target = { square: string; type: string; color: Color }

// The blundered piece first, then the player's pieces, then the coach's own. Each king goes last of its side.
export function laserOrder(pieces: Target[], player: Color, first?: string) {
  const rank = (piece: Target) => (piece.square === first ? 0 : (piece.color === player ? 1 : 3) + (piece.type === 'k' ? 1 : 0))
  return pieces
    .map((piece) => ({ square: piece.square, key: rank(piece) + Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map((piece) => piece.square)
}

// Milliseconds before shot number `shot`: a long stare after the first, then faster and faster.
export const laserDelay = (shot: number) => (shot === 0 ? 900 : Math.max(70, 3000 * 0.82 ** (shot - 1)))
