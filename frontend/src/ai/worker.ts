import { Chess } from 'chess.js'
import { chooseMove } from './choose.ts'

export type Request = { id: number; moves: string[] }
export type Answer = { id: number; san?: string }

// The search runs off the main thread, so the board and the clocks never freeze.
self.onmessage = (event: MessageEvent<Request>) => {
  const game = new Chess()
  for (const san of event.data.moves) game.move(san)
  self.postMessage({ id: event.data.id, san: chooseMove(game) } satisfies Answer)
}
