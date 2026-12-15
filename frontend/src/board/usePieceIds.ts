import { useRef } from 'react'
import type { Chess, Color, PieceSymbol, Square } from 'chess.js'

export type Placed = { id: number; type: PieceSymbol; color: Color; square: Square }

// A piece keeps its id from one position to the next, so React keeps its element
// and the CSS transition slides it to its new square.
export function usePieceIds(game: Chess, lastMove?: { from: string; to: string } | null): Placed[] {
  const store = useRef({ nextId: 0, bySquare: new Map<Square, Placed>() })
  const previous = store.current.bySquare
  const current = new Map<Square, Placed>()

  const moved = []
  for (const piece of game.board().flat()) {
    if (!piece) continue
    const before = previous.get(piece.square)
    if (before && before.type === piece.type && before.color === piece.color) current.set(piece.square, before)
    else moved.push(piece)
  }

  const gone = [...previous.values()].filter((piece) => current.get(piece.square) !== piece)
  const take = (match: (piece: Placed) => boolean) => {
    const index = gone.findIndex(match)
    return index < 0 ? undefined : gone.splice(index, 1)[0]
  }
  for (const piece of moved) {
    // The piece that left the last move's origin (a promoted pawn changes type), else a lost twin (castling rook, history jump).
    const fromOrigin = lastMove?.to === piece.square ? take((old) => old.square === lastMove.from && old.color === piece.color) : undefined
    const same = fromOrigin ?? take((old) => old.type === piece.type && old.color === piece.color)
    current.set(piece.square, { id: same ? same.id : store.current.nextId++, type: piece.type, color: piece.color, square: piece.square })
  }

  store.current.bySquare = current
  return [...current.values()].sort((a, b) => a.id - b.id)
}
