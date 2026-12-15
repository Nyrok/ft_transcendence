import type { Chess, Move, PieceSymbol } from 'chess.js'

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const CAPTURE_RATE = 2 / 3

// TODO: stand-in until the minimax engine (P5): the best capture most of the time, a random move otherwise.
export function stubMove(game: Chess): Move {
  const moves = game.moves({ verbose: true })
  const gain = (move: Move) => (move.captured ? VALUE[move.captured] : 0)
  const best = [...moves].sort((a, b) => gain(b) - gain(a))[0]
  return best.captured && Math.random() < CAPTURE_RATE ? best : moves[Math.floor(Math.random() * moves.length)]
}
