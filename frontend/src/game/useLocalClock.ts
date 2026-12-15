import { useEffect, useState } from 'react'
import type { Chess, Color } from 'chess.js'
import type { Cadence } from './cadences'

// TODO: local games only; online the server owns the clocks.
export function useLocalClock(game: Chess, cadence: Cadence, running: boolean) {
  const start = cadence.minutes * 60
  const [clock, setClock] = useState<Record<Color, number>>({ w: start, b: start })

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      const side = game.turn()
      setClock((c) => ({ ...c, [side]: Math.max(0, c[side] - 1) }))
    }, 1000)
    return () => clearInterval(timer)
  }, [running])

  const addIncrement = (side: Color) => cadence.increment && setClock((c) => ({ ...c, [side]: c[side] + cadence.increment }))
  const flagged: Color | null = clock.w === 0 ? 'w' : clock.b === 0 ? 'b' : null
  return { clock, addIncrement, flagged }
}
