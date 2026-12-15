import type { Game, Side } from './game.ts'
import { broadcast } from './registry.ts'

const MAX_LENGTH = 300

export function chat(game: Game, side: Side, text: unknown) {
  const clean = typeof text === 'string' ? text.trim().slice(0, MAX_LENGTH) : ''
  if (!clean) return
  const line = { from: game.players[side].pseudo, text: clean, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }
  game.chat.push(line)
  broadcast(game, { t: 'chat', ...line })
}
