import { useEffect, useMemo, useState } from 'react'
import { Chess, type Move } from 'chess.js'

// Lets the user step back through the game. `ply` is the number of moves shown.
export function useHistoryView(game: Chess, history: Move[]) {
  const [view, setView] = useState<number | null>(null) // null = live position

  useEffect(() => setView(null), [history.length])

  const shown = useMemo(() => {
    if (view === null) return game
    const past = new Chess()
    history.slice(0, view).forEach((move) => past.move(move.san))
    return past
  }, [view, history.length])

  const ply = view ?? history.length
  return {
    shown,
    ply,
    live: view === null,
    lastMove: history[ply - 1],
    goTo: (to: number) => setView(to >= history.length ? null : Math.max(0, to)),
  }
}
