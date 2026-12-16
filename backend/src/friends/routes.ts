import type { FastifyPluginAsync } from 'fastify'
import { requireUser } from '../http/requireUser.ts'
import { body } from '../http/schemas.ts'
import { otherPlayer } from '../users/players.ts'
import { friendList } from './list.ts'
import { accept, remove, request } from './requests.ts'

export const friendRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)

  app.get('/api/friends', (req) => friendList(req.user.id))

  const actions = { request, accept, remove }
  for (const [name, action] of Object.entries(actions))
    app.post<{ Body: { pseudo: string } }>(`/api/friends/${name}`, { schema: body({ pseudo: 'string' }) }, async (req) => {
      await action(req.user.id, await otherPlayer(req.user.id, req.body.pseudo, 'Vous ne pouvez pas vous ajouter vous-même'))
      return friendList(req.user.id)
    })
}
