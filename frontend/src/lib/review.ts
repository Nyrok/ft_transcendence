import { Chess, type Move, type PieceSymbol } from 'chess.js'

// Move classification. Icons live in public/classifications/<rating>.png.
export const RATINGS = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'forced', 'inaccuracy', 'mistake', 'miss', 'blunder'] as const
export type Rating = (typeof RATINGS)[number]

export const ratingLabel: Record<Rating, string> = {
  brilliant: 'Brillant',
  great: 'Très bon',
  best: 'Meilleur',
  excellent: 'Excellent',
  good: 'Bon',
  book: 'Théorique',
  forced: 'Forcé',
  inaccuracy: 'Imprécision',
  mistake: 'Erreur',
  miss: 'Occasion manquée',
  blunder: 'Gaffe',
}

export type Review = {
  rating: Rating
  /** Pawns lost against the best move, capped. */
  loss: number
  /** Position after the move, in centipawns for White. ±MATE when a mate is on the board or one move away. */
  eval: number
  opening?: string
}

const OPENINGS: [string, string][] = [
  ['Une Italienne', 'e4 e5 Nf3 Nc6 Bc4 Bc5'],
  ['Une défense des deux cavaliers', 'e4 e5 Nf3 Nc6 Bc4 Nf6'],
  ['Une Espagnole', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7'],
  ['Une Écossaise', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4'],
  ['Une Petrov', 'e4 e5 Nf3 Nf6'],
  ['Une Sicilienne', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3'],
  ['Une Sicilienne', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4'],
  ['Une Française', 'e4 e6 d4 d5 Nc3 Nf6'],
  ['Une Caro-Kann', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4'],
  ['Une Scandinave', 'e4 d5 exd5 Qxd5 Nc3 Qa5'],
  ['Un gambit dame refusé', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7'],
  ['Une Slave', 'd4 d5 c4 c6 Nf3 Nf6 Nc3'],
  ['Une Est-indienne', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6'],
  ['Un système de Londres', 'd4 d5 Bf4 Nf6 e3 e6 Nf3'],
  ['Une Anglaise', 'c4 e5 Nc3 Nf6 Nf3 Nc6'],
]

const VAL: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
export const MATE = 100_000

// ponytail: the search goes through chess.js internals (_moves, _makeMove, _undoMove, _board).
// The public moves({ verbose: true }) builds two FENs per move and is ~50x slower, which
// makes a 2-ply search take seconds. chess.js is pinned to 1.x; review.test.ts fails if these move.
type Raw = { piece: PieceSymbol; captured?: PieceSymbol }
type Engine = {
  _moves(o: { legal: boolean }): Raw[]
  _makeMove(m: Raw): void
  _undoMove(): unknown
  _board: ({ type: PieceSymbol; color: 'w' | 'b' } | undefined)[]
}

/** Material plus a little centralisation, in centipawns, for the side to move. */
function evaluate(g: Chess) {
  const board = (g as unknown as Engine)._board
  let score = 0
  for (let i = 0; i < 120; i++) {
    const p = i & 0x88 ? undefined : board[i] // 0x88 board, a8 = 0
    if (!p) continue
    const file = i & 15
    const rank = 7 - (i >> 4)
    const center = 3.5 - Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5))
    const pos = p.type === 'p' ? (p.color === 'w' ? rank : 7 - rank) * 3 + center * 4 : p.type === 'n' || p.type === 'b' ? center * 8 : 0
    score += (p.color === g.turn() ? 1 : -1) * (VAL[p.type] + pos)
  }
  return score
}

/** Captures only, so a defended piece does not look free at the horizon. */
function quiesce(g: Chess, alpha: number, beta: number, depth: number): number {
  const e = g as unknown as Engine
  const moves = e._moves({ legal: true })
  if (!moves.length) return g.inCheck() ? -MATE : 0
  const stand = evaluate(g)
  if (depth === 0 || stand >= beta) return stand
  alpha = Math.max(alpha, stand)
  const captures = moves.filter((m) => m.captured).sort((a, b) => VAL[b.captured!] - VAL[a.captured!])
  for (const m of captures) {
    e._makeMove(m)
    const score = -quiesce(g, -beta, -alpha, depth - 1)
    e._undoMove()
    if (score >= beta) return score
    alpha = Math.max(alpha, score)
  }
  return alpha
}

/**
 * Score of every legal move, best first.
 * ponytail: 2 plies + captures on a material evaluation. It sees hung pieces and
 * simple tactics, nothing positional. Swap for the minimax engine (P5) or Stockfish
 * when one lands; classify() only needs this list.
 */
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

/** Classifies the move at index `ply` of a game given as SAN moves. */
export function classify(sans: string[], ply: number): Review {
  const { after, ...review } = judge(sans, ply)
  return { ...review, eval: ply % 2 === 0 ? after : -after }
}

/** `after` is the position once the move is played, for the side that played it. */
function judge(sans: string[], ply: number): Omit<Review, 'eval'> & { after: number } {
  const line = sans.slice(0, ply + 1).join(' ')
  const book = OPENINGS.find(([, moves]) => moves.startsWith(line))
  const g = new Chess()
  for (const san of sans.slice(0, ply)) g.move(san)
  if (book) {
    g.move(sans[ply])
    return { rating: 'book', loss: 0, after: -evaluate(g), opening: book[1] === line ? book[0] : undefined }
  }
  const before = evaluate(g)
  const scored = scoreMoves(g)
  if (scored.length === 1) return { rating: 'forced', loss: 0, after: scored[0].score }

  const best = scored[0]
  const played = scored.find((s) => s.move.san === sans[ply])!
  const after = played.score
  const diff = best.score - played.score
  const loss = Math.min(diff, 900) / 100

  if (diff <= 10) {
    const { move } = played
    g.move(move)
    const them = g.turn()
    const cheapest = Math.min(...g.attackers(move.to, them).map((sq) => VAL[g.get(sq)!.type] || MATE))
    const offered = move.piece !== 'p' && move.piece !== 'k' && VAL[move.piece] > (move.captured ? VAL[move.captured] : 0)
    const sacrifice = offered && (cheapest < VAL[move.piece] || (cheapest < MATE && !g.attackers(move.to, move.color).length))
    g.undo()
    if (sacrifice && played.score > before - 50) return { rating: 'brilliant', loss, after }
    if (!move.captured && best.score - scored[1].score >= 150) return { rating: 'great', loss, after }
    return { rating: 'best', loss, after }
  }
  // Something was there to win and the move simply walked past it.
  if (best.score - before >= 250 && diff >= 200 && played.score >= before - 100) return { rating: 'miss', loss, after }
  const rating = diff <= 35 ? 'excellent' : diff <= 80 ? 'good' : diff <= 150 ? 'inaccuracy' : diff <= 300 ? 'mistake' : 'blunder'
  return { rating, loss, after }
}

/**
 * "This game was worth N ELO": a joke number from the average loss per move.
 * ponytail: made-up scale, not a performance rating.
 */
export function estimateElo(reviews: Pick<Review, 'rating' | 'loss'>[]) {
  const judged = reviews.filter((r) => r.rating !== 'book' && r.rating !== 'forced')
  if (judged.length < 5) return null // too short to joke about
  const avg = judged.reduce((sum, r) => sum + Math.min(r.loss, 5), 0) / judged.length
  return Math.round(Math.max(300, 2300 - avg * 1100) / 10) * 10
}
