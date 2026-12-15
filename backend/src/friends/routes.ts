import type { FastifyPluginAsync } from 'fastify'
import { check } from '../auth/rules.ts'
import { db, sameText } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { badRequest, notFound } from '../http/errors.ts'
import { requireUser } from '../http/requireUser.ts'
import { body } from '../http/schemas.ts'
import { friendList } from './list.ts'
import { accept, remove, request } from './requests.ts'

async function otherPlayer(me: number, pseudo: string) {
  check({ pseudo })
  const [other] = await db.select({ id: users.id }).from(users).where(sameText(users.pseudo, pseudo))
  if (!other) throw notFound('Aucun joueur avec ce pseudo')
  if (other.id === me) throw badRequest('Vous ne pouvez pas vous ajouter vous-même')
  return other.id
}

export const friendRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)

  app.get('/api/friends', (req) => friendList(req.user.id))

  const actions = { request, accept, remove }
  for (const [name, action] of Object.entries(actions))
    app.post<{ Body: { pseudo: string } }>(`/api/friends/${name}`, { schema: body({ pseudo: 'string' }) }, async (req) => {
      await action(req.user.id, await otherPlayer(req.user.id, req.body.pseudo))
      return friendList(req.user.id)
    })
}
