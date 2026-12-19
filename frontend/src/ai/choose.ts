import type { Chess } from 'chess.js'
import { bookReplies } from '../review/openings.ts'
import { MATE } from '../review/search.ts'
import { search, type Scored } from './search.ts'

const DEPTH = 3
const BUDGET_MS = 900
const CLOSE = 30 // centipawns: moves this close to the best one are all acceptable
const SLIP = 160 // how much a slip may cost
const SLIP_RATE = 0.12

const within = (scored: Scored[], margin: number) => scored.filter((s) => s.score >= scored[0].score - margin)
const pick = <T>(items: T[], random: number) => items[Math.floor(random * items.length)]

// The coach follows the openings it knows. After that it does not always play the best move: it picks
// among the moves that are about as good, and now and then it slips to a weaker one, as a person would.
// It never passes up a mate.
export function chooseMove(game: Chess, random: () => number = Math.random) {
  const book = bookReplies(game.history())
  if (book.length) return pick(book, random())
  const scored = search(game, DEPTH, SLIP, BUDGET_MS)
  if (!scored.length) return undefined
  if (scored[0].score >= MATE) return scored[0].move.san
  const slips = random() < SLIP_RATE
  return pick(within(scored, slips ? SLIP : CLOSE), random()).move.san
}
