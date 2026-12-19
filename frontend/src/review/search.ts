import type { Chess, Move, PieceSymbol } from 'chess.js'

export const VALUE: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
export const MATE = 100_000

// ponytail: uses chess.js internals (_moves, _makeMove, _undoMove, _board): the public moves({ verbose: true })
// is ~50x slower. chess.js is pinned to 1.x and review.test.ts fails if these change.
export type Raw = { piece: PieceSymbol; captured?: PieceSymbol }
export type Engine = {
  _moves(o: { legal: boolean }): Raw[]
  _makeMove(m: Raw): void
  _undoMove(): unknown
  _board: ({ type: PieceSymbol; color: 'w' | 'b' } | undefined)[]
}

// Material plus a little centralisation, in centipawns, for the side to move.
export function evaluate(g: Chess) {
  const board = (g as unknown as Engine)._board
  let score = 0
  for (let i = 0; i < 120; i++) {
    const p = i & 0x88 ? undefined : board[i]
    if (!p) continue
    const file = i & 15
    const rank = 7 - (i >> 4)
    const center = 3.5 - Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5))
    const pos = p.type === 'p' ? (p.color === 'w' ? rank : 7 - rank) * 3 + center * 4 : p.type === 'n' || p.type === 'b' ? center * 8 : 0
    score += (p.color === g.turn() ? 1 : -1) * (VALUE[p.type] + pos)
  }
  return score
}

// Captures only, so a defended piece does not look free at the horizon.
export function quiesce(g: Chess, alpha: number, beta: number, depth: number): number {
  const e = g as unknown as Engine
  const moves = e._moves({ legal: true })
  if (!moves.length) return g.inCheck() ? -MATE : 0
  const stand = evaluate(g)
  if (depth === 0 || stand >= beta) return stand
  alpha = Math.max(alpha, stand)
  const captures = moves.filter((m) => m.captured).sort((a, b) => VALUE[b.captured!] - VALUE[a.captured!])
  for (const m of captures) {
    e._makeMove(m)
    const score = -quiesce(g, -beta, -alpha, depth - 1)
    e._undoMove()
    if (score >= beta) return score
    alpha = Math.max(alpha, score)
  }
  return alpha
}

// ponytail: 2 plies + captures on a material evaluation: it sees hung pieces and simple tactics,
// nothing positional. The coach's own search is in ai/search.ts.
export function scoreMoves(g: Chess): { move: Move; score: number }[] {
  const e = g as unknown as Engine
  return g
    .moves({ verbose: true })
    .map((move) => {
      g.move(move)
      let worst = MATE
      const replies = e._moves({ legal: true })
      if (!replies.length) worst = g.inCheck() ? MATE : 0
      for (const r of replies) {
        e._makeMove(r)
        worst = Math.min(worst, quiesce(g, -MATE, worst, 3))
        e._undoMove()
      }
      g.undo()
      return { move, score: worst }
    })
    .sort((a, b) => b.score - a.score)
}
