import type { Tx } from '../db/client.ts'
import { post } from './messages.ts'

const REASONS: Record<string, string> = {
  checkmate: 'par échec et mat',
  resign: 'par abandon',
  time: 'au temps',
  stalemate: 'par pat',
  repetition: 'par répétition',
  material: 'faute de matériel',
  fifty: 'par la règle des 50 coups',
  agreement: 'par accord mutuel',
}

type Player = { id: number; pseudo: string }

// Notices land in the conversation of the two players concerned.
export const gameFinished = (white: Player, black: Player, result: 'w' | 'b' | 'd', reason: string) =>
  post(white.id, black.id, `Partie terminée : ${result === 'd' ? 'nulle' : `victoire de ${(result === 'w' ? white : black).pseudo}`} ${REASONS[reason] ?? ''}`.trim(), 'notice')

export const matchReady = (tx: Tx, a: number, b: number, tournament: { id: number; name: string }) =>
  post(a, b, `Tournoi « ${tournament.name} » : votre match est prêt`, 'notice', `/tournois/${tournament.id}`, tx)
