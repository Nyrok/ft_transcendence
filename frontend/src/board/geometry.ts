import type { Chess, Color, Square } from 'chess.js'

export const FILES = 'abcdefgh'
const SQUARE = 12.5 // % of the board

export type FromTo = { from: Square; to: Square }

export function layout(orientation: Color) {
  const ranks = orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const files = orientation === 'w' ? [...FILES] : [...FILES].reverse()
  const cornerOf = (square: string) => ({ left: `${files.indexOf(square[0]) * SQUARE}%`, top: `${ranks.indexOf(+square[1]) * SQUARE}%` })
  return { ranks, files, cornerOf }
}

export const isLight = (file: string, rank: number) => (FILES.indexOf(file) + rank) % 2 === 0

export const kingSquare = (game: Chess, color: Color) => game.board().flat().find((piece) => piece?.type === 'k' && piece.color === color)?.square
