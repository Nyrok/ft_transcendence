import type { FastifyPluginAsync } from 'fastify'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { statusOf } from '../friends/presence.ts'
import { requireUser } from '../http/requireUser.ts'
import { body } from '../http/schemas.ts'
import { avatarUrl } from '../users/avatarFiles.ts'
import { otherPlayer } from '../users/players.ts'
import { conversations } from './conversations.ts'
import { conversation, send } from './messages.ts'

const SELF = 'Vous ne pouvez pas vous écrire à vous-même'

async function thread(me: number, other: number) {
  const [player] = await db.select({ pseudo: users.pseudo, avatar: users.avatar }).from(users).where(eq(users.id, other))
  return { player: { ...player, avatar: avatarUrl(player.avatar), status: statusOf(other) }, messages: await conversation(me, other) }
}

export const chatRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)

  app.get('/api/chat', (req) => conversations(req.user.id))

  app.get<{ Params: { pseudo: string } }>('/api/chat/:pseudo', async (req) => thread(req.user.id, await otherPlayer(req.user.id, req.params.pseudo, SELF)))

  app.post<{ Params: { pseudo: string }; Body: { text: string } }>('/api/chat/:pseudo', { schema: body({ text: 'string' }) }, async (req) => {
    const other = await otherPlayer(req.user.id, req.params.pseudo, SELF)
    await send(req.user.id, other, req.body.text)
    return thread(req.user.id, other)
  })
}
