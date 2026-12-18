import { useEffect, useState } from 'react'
import type { Chess, Color } from 'chess.js'

export type Clock = Record<Color, number> // seconds

// Counts down for the side to move. In a server game it only fills the gap between two
// messages: every move brings the server's clock back.
export function useClock(game: Chess, startSeconds: number, running: boolean) {
  const [clock, setClock] = useState<Clock>({ w: startSeconds, b: startSeconds })

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      const side = game.turn()
      setClock((c) => ({ ...c, [side]: Math.max(0, c[side] - 1) }))
    }, 1000)
    return () => clearInterval(timer)
  }, [running])

  return [clock, setClock] as const
}
