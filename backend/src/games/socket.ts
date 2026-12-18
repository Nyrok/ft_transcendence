import type { FastifyPluginAsync, FastifyRequest } from 'fastify'
import type { WebSocket } from 'ws'
import { unauthorized } from '../http/errors.ts'
import { requireUser } from '../http/requireUser.ts'
import type { Player } from '../users/players.ts'
import { other, sideOf } from './game.ts'
import { handleMessage } from './messages.ts'
import { active, send, sockets, stopWaiting, stopWatching } from './registry.ts'
import { snapshot } from './snapshot.ts'

const SESSION_OPENED_ELSEWHERE = 4000

async function sameOrigin(req: FastifyRequest) {
  const { origin, host } = req.headers
  if (origin && !(URL.canParse(origin) && new URL(origin).host === host)) throw unauthorized()
}

function tellOpponent(userId: number, online: boolean) {
  const game = active.get(userId)
  if (game) send(game.players[other(sideOf(game, userId))].id, { t: 'presence', online })
}

function connect(socket: WebSocket, user: Player) {
  sockets.get(user.id)?.close(SESSION_OPENED_ELSEWHERE, 'Session ouverte ailleurs')
  sockets.set(user.id, socket)
  const game = active.get(user.id)
  if (game) send(user.id, snapshot(game, user.id))
  tellOpponent(user.id, true)

  socket.on('message', (data) => {
    try {
      const message = JSON.parse(String(data))
      if (message && typeof message === 'object') handleMessage(user.id, message)
    } catch (e) {
      if (!(e instanceof SyntaxError)) console.error(e)
    }
  })

  // Leaving does not end the game: the clock keeps running and the player can come back.
  socket.on('close', () => {
    if (sockets.get(user.id) !== socket) return
    sockets.delete(user.id)
    stopWaiting(user.id)
    stopWatching(user.id)
    tellOpponent(user.id, false)
  })
}

export const gameSocket: FastifyPluginAsync = async (app) => {
  app.get('/ws', { websocket: true, onRequest: [sameOrigin, requireUser] }, (socket, req) => connect(socket, req.user))
}
