import { Chess } from 'chess.js'
import { db } from '../db/client.ts'
import { aiGames } from '../db/schema.ts'
import { isCadence } from '../games/cadences.ts'
import { badRequest } from '../http/errors.ts'
import { notifyAnalyticsUpdate } from './events.ts'
import type { GameOutcome, GameReason, PieceColor } from './types.ts'

// Same name as frontend/src/coach/coach.ts.
export const AI_NAME = 'GothamChess'

export type AiGameBody = { cadence: string; color: PieceColor; moves: string; flagged?: PieceColor }

function replay(moves: string) {
  const chess = new Chess()
  try {
    for (const san of moves.trim().split(/\s+/)) chess.move(san)
  } catch {
    throw badRequest('Coups invalides')
  }
  return chess
}

// The board decides first; otherwise the game stopped on a flag, or on the player's resignation.
function outcome(chess: Chess, color: PieceColor, flagged?: PieceColor): { result: GameOutcome; reason: GameReason } {
  if (chess.isCheckmate()) return { result: chess.turn() === color ? 'loss' : 'win', reason: 'checkmate' }
  if (chess.isStalemate()) return { result: 'draw', reason: 'stalemate' }
  if (chess.isThreefoldRepetition()) return { result: 'draw', reason: 'repetition' }
  if (chess.isInsufficientMaterial()) return { result: 'draw', reason: 'material' }
  if (chess.isDraw()) return { result: 'draw', reason: 'fifty' }
  if (flagged) return { result: flagged === color ? 'loss' : 'win', reason: 'time' }
  return { result: 'loss', reason: 'resign' }
}

// These games run in the browser: the result is worked out here from the moves, and never changes the ELO.
export async function recordAiGame(userId: number, { cadence, color, moves, flagged }: AiGameBody) {
  if (!isCadence(cadence)) throw badRequest('Cadence invalide')
  if (!moves.trim()) throw badRequest('Aucun coup joué')
  const chess = replay(moves)
  const ended = outcome(chess, color, flagged)
  const [saved] = await db
    .insert(aiGames)
    .values({ userId, color, cadence, ...ended, moves: chess.history().join(' ') })
    .returning({ id: aiGames.id })
  notifyAnalyticsUpdate([userId], 'data_changed')
  return { id: saved.id, ...ended }
}
