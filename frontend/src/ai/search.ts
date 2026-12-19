import type { Chess, Move } from 'chess.js'
import { MATE, VALUE, quiesce, type Engine, type Raw } from '../review/search.ts'

const QUIESCENCE_DEPTH = 3
const captureFirst = (a: Raw, b: Raw) => (b.captured ? VALUE[b.captured] : 0) - (a.captured ? VALUE[a.captured] : 0)

// Negamax with alpha-beta pruning. The score is for the side to move.
function negamax(game: Chess, depth: number, alpha: number, beta: number): number {
  if (depth === 0) return quiesce(game, alpha, beta, QUIESCENCE_DEPTH)
  const engine = game as unknown as Engine
  const moves = engine._moves({ legal: true })
  // Being mated sooner is worse, so the search prefers the quickest mate.
  if (!moves.length) return game.inCheck() ? -(MATE + depth) : 0

  for (const move of moves.sort(captureFirst)) {
    engine._makeMove(move)
    const score = -negamax(game, depth - 1, -beta, -alpha)
    engine._undoMove()
    if (score >= beta) return score
    alpha = Math.max(alpha, score)
  }
  return alpha
}

export type Scored = { move: Move; score: number }

// Every legal move with its score, best first. Moves worse than the best by more than `margin`
// are only known to be bad: their score is an upper bound.
function searchRoot(game: Chess, depth: number, margin: number, order: Move[]): Scored[] {
  let best = -Infinity
  const scored = order.map((move) => {
    game.move(move)
    const score = -negamax(game, depth - 1, -Infinity, -(best - margin))
    game.undo()
    best = Math.max(best, score)
    return { move, score }
  })
  return scored.sort((a, b) => b.score - a.score)
}

// Iterative deepening: each depth starts from the previous one's ordering, and the search
// stops deepening once the time budget is spent.
export function search(game: Chess, maxDepth: number, margin: number, budgetMs: number): Scored[] {
  const started = performance.now()
  let scored: Scored[] = game.moves({ verbose: true }).map((move) => ({ move, score: 0 }))
  for (let depth = 1; depth <= maxDepth; depth++) {
    scored = searchRoot(game, depth, margin, scored.map((s) => s.move))
    if (performance.now() - started > budgetMs) break
  }
  return scored
}
