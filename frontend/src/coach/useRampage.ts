import { useEffect, useState } from 'react'
import type { Chess } from 'chess.js'
import { laserDelay, laserOrder } from './rage'
import { zap } from './zap'

// Once `active`, every piece of the board is burnt one after the other. Returns the squares hit so far.
export function useRampage(active: boolean, game: Chess, first?: string) {
  const [burnt, setBurnt] = useState<string[]>([])

  useEffect(() => {
    if (!active) return
    const order = laserOrder(game.board().flat().filter((piece) => piece !== null), first)
    let timer: number
    const fire = (shot: number) => {
      if (shot === order.length) return
      timer = window.setTimeout(() => {
        zap()
        setBurnt(order.slice(0, shot + 1))
        fire(shot + 1)
      }, laserDelay(shot))
    }
    fire(0)
    return () => clearTimeout(timer)
  }, [active])

  return burnt
}
