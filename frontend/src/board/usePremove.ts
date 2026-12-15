import { useEffect, useState } from 'react'
import type { Chess, PieceSymbol, Square } from 'chess.js'
import type { FromTo } from './geometry'

type OnMove = (from: Square, to: Square, promotion?: PieceSymbol) => void

// A premove is played as soon as the turn comes back, if it is legal by then. A promotion gives a queen.
export function usePremove(game: Chess, live: boolean, canMove: boolean, onMove?: OnMove) {
  const [premove, setPremove] = useState<FromTo | null>(null)

  useEffect(() => {
    if (!premove || !canMove) return
    const move = game.moves({ square: premove.from, verbose: true }).find((m) => m.to === premove.to)
    setPremove(null)
    if (move) onMove?.(premove.from, premove.to, move.promotion ? 'q' : undefined)
  }, [canMove, premove])

  useEffect(() => {
    if (!live) setPremove(null)
  }, [live])

  return [premove, setPremove] as const
}
