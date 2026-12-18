import { Chess } from 'chess.js'
import type { Player } from '../users/players.ts'
import { CADENCES, type CadenceId } from './cadences.ts'

export type Side = 'w' | 'b'
export type Result = Side | 'd'

export type Game = {
  id: number
  cadence: CadenceId
  chess: Chess
  players: Record<Side, Player>
  clock: Record<Side, number> // ms left, as of `since`
  since: number
  timer?: NodeJS.Timeout
  drawOffer?: Side
  chat: { from: string; text: string; time: string }[]
  match?: number
  watchers: Set<number>
}

export const other = (side: Side): Side => (side === 'w' ? 'b' : 'w')
export const sideOf = (game: Game, userId: number): Side => (game.players.w.id === userId ? 'w' : 'b')

let lastId = 0

export function newGame(one: Player, two: Player, cadence: CadenceId, match?: number): Game {
  const [w, b] = Math.random() < 0.5 ? [one, two] : [two, one]
  const ms = CADENCES[cadence][0] * 1000
  return { id: ++lastId, watchers: new Set(), cadence, chess: new Chess(), players: { w, b }, clock: { w: ms, b: ms }, since: Date.now(), chat: [], match }
}
