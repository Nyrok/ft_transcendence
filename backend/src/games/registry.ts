import type { WebSocket } from 'ws'
import type { Player } from '../users/players.ts'
import type { CadenceId } from './cadences.ts'
import type { Game } from './game.ts'

export const sockets = new Map<number, WebSocket>()
export const active = new Map<number, Game>()
export const watching = new Map<number, Game>()
// TODO: one waiting player per cadence, no rating range.
export const queue = new Map<CadenceId, Player>()
// Players waiting for a known opponent: a tournament match or a challenge sent in the chat.
export const lobby = new Map<string, Player>()

export const isConnected = (userId: number) => sockets.has(userId)
export const isPlaying = (userId: number) => active.has(userId)

export function send(userId: number, message: object) {
  const socket = sockets.get(userId)
  if (socket && socket.readyState === socket.OPEN) socket.send(JSON.stringify(message))
}

export const broadcast = (game: Game, message: object) => [game.players.w.id, game.players.b.id, ...game.watchers].forEach((id) => send(id, message))

export const liveGames = () => [...new Set(active.values())]

export function stopWatching(userId: number) {
  watching.get(userId)?.watchers.delete(userId)
  watching.delete(userId)
}

export function stopWaiting(userId: number) {
  for (const [cadence, player] of queue) if (player.id === userId) queue.delete(cadence)
  for (const [key, player] of lobby) if (player.id === userId) lobby.delete(key)
}
