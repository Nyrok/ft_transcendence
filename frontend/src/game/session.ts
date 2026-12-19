import type { Chess, Color, PieceSymbol, Square } from 'chess.js'
import type { Cadence } from './cadences'

export type Mode = 'online' | 'ia' | 'watch'

export type End = {
  result: 'win' | 'loss' | 'draw' | null // from the user's side, null when watching
  title: string
  text: string
  flagged?: Color
}

export type SeatInfo = { name: string; elo: number | null; avatar?: string | null }
export type ChatLine = { from: string; text: string; time: string }
export type PlayerMove = { from: Square; to: Square; promotion?: PieceSymbol }

// What the game screen needs, whether the game runs on the server or in the browser.
export type Session = {
  mode: Mode
  cadence: Cadence
  match: number | null
  challenge?: number | null
  exit: string
  game: Chess
  me: Color
  clock: Record<Color, number> // seconds
  end: End | null
  saveFailed?: boolean // the finished game could not be added to the statistics
  opponent: SeatInfo
  player: SeatInfo
  searching: boolean
  opponentOnline: boolean
  drawOffer: 'in' | 'out' | null
  chat: ChatLine[]
  connected: boolean
  ping: number | null
  play: (move: PlayerMove) => void
  resign: () => void
  burn?: () => void // the coach ends the game its own way
  offerDraw: () => void
  acceptDraw: () => void
  declineDraw: () => void
  sendChat: (text: string) => void
  cancelSearch: () => void
}

export const otherColor = (color: Color): Color => (color === 'w' ? 'b' : 'w')
export const sideName = (color: Color) => (color === 'w' ? 'Blancs' : 'Noirs')
