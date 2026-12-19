import type { Color, Move } from 'chess.js'
import type { Review } from '../review/classify'

// One blunder and the coach stops smiling, two and it looms, three and it burns the board.
export const RAMPAGE = 3

export const blunders = (history: Move[], reviews: Review[], player: Color) =>
  reviews.filter((review, i) => review.rating === 'blunder' && history[i].color === player).length

// The blundered piece first, then the others at random, kings last.
export function laserOrder(pieces: { square: string; type: string }[], first?: string) {
  const rank = (piece: { square: string; type: string }) => (piece.square === first ? 0 : piece.type === 'k' ? 2 : 1)
  return pieces
    .map((piece) => ({ square: piece.square, key: rank(piece) + Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map((piece) => piece.square)
}

// Milliseconds before shot number `shot`: it fires faster and faster.
export const laserDelay = (shot: number) => Math.max(70, 950 * 0.84 ** shot)
