import { Chess, type Move } from 'chess.js'
import { bookMove } from './openings.ts'
import type { Rating } from './ratings.ts'
import { MATE, VALUE, evaluate, scoreMoves } from './search.ts'

export type Review = {
  rating: Rating
  loss: number // pawns lost against the best move, capped
  eval: number // position after the move, in centipawns for White
  opening?: string
}

type Judged = Omit<Review, 'eval'> & { after: number } // `after`: the position for the side that moved

export function classify(sans: string[], ply: number): Review {
  const { after, ...review } = judge(sans, ply)
  return { ...review, eval: ply % 2 === 0 ? after : -after }
}

function judge(sans: string[], ply: number): Judged {
  const game = new Chess()
  for (const san of sans.slice(0, ply)) game.move(san)

  const book = bookMove(sans.slice(0, ply + 1).join(' '))
  if (book) {
    game.move(sans[ply])
    return { rating: 'book', loss: 0, after: -evaluate(game), opening: book.name }
  }

  const before = evaluate(game)
  const scored = scoreMoves(game)
  if (scored.length === 1) return { rating: 'forced', loss: 0, after: scored[0].score }

  const [best, second] = scored
  const played = scored.find((s) => s.move.san === sans[ply])!
  const after = played.score
  const diff = best.score - played.score
  const loss = Math.min(diff, 900) / 100

  if (diff <= 10) {
    if (isSacrifice(game, played.move) && played.score > before - 50) return { rating: 'brilliant', loss, after }
    if (!played.move.captured && best.score - second.score >= 150) return { rating: 'great', loss, after }
    return { rating: 'best', loss, after }
  }
  const walkedPastAWin = best.score - before >= 250 && diff >= 200 && played.score >= before - 100
  if (walkedPastAWin) return { rating: 'miss', loss, after }
  const rating = diff <= 35 ? 'excellent' : diff <= 80 ? 'good' : diff <= 150 ? 'inaccuracy' : diff <= 300 ? 'mistake' : 'blunder'
  return { rating, loss, after }
}

// A piece left where a cheaper one can take it, or where nothing defends it.
function isSacrifice(game: Chess, move: Move) {
  const offered = move.piece !== 'p' && move.piece !== 'k' && VALUE[move.piece] > (move.captured ? VALUE[move.captured] : 0)
  if (!offered) return false
  game.move(move)
  const cheapest = Math.min(...game.attackers(move.to, game.turn()).map((square) => VALUE[game.get(square)!.type] || MATE))
  const defended = game.attackers(move.to, move.color).length > 0
  game.undo()
  return cheapest < VALUE[move.piece] || (cheapest < MATE && !defended)
}
