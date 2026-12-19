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
import { block, hasBlocked, unblock } from './blocks.ts'
import { tell } from './events.ts'
import { invite } from './invites.ts'
import { conversation, send } from './messages.ts'
import { closeStreams, streamTo } from './stream.ts'

const SELF = 'Vous ne pouvez pas vous écrire à vous-même'

async function thread(me: number, other: number) {
  const [player] = await db.select({ pseudo: users.pseudo, avatar: users.avatar }).from(users).where(eq(users.id, other))
  return {
    player: { ...player, avatar: avatarUrl(player.avatar), status: statusOf(other) },
    blocked: await hasBlocked(me, other),
    // Known in advance, so the page does not offer a message that would be refused.
    muted: await hasBlocked(other, me),
    messages: await conversation(me, other),
  }
}

type Target = { Params: { pseudo: string } }

export const chatRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)
  app.addHook('onClose', async () => closeStreams())

  app.get('/api/chat', (req) => conversations(req.user.id))
  app.get('/api/chat-events', (req, reply) => streamTo(reply, req.user.id))
  app.get<Target>('/api/chat/:pseudo', async (req) => thread(req.user.id, await otherPlayer(req.user.id, req.params.pseudo, SELF)))

  // Each action answers with the conversation as it now stands.
  const actions: Record<string, (me: number, other: number, body: Record<string, unknown>) => Promise<unknown>> = {
    '': (me, other, { text }) => send(me, other, String(text ?? '')),
    '/invite': (me, other, { cadence }) => invite(me, other, cadence),
    '/block': (me, other) => block(me, other),
    '/unblock': (me, other) => unblock(me, other),
  }
  for (const [path, action] of Object.entries(actions))
    app.post<Target & { Body: Record<string, unknown> }>(`/api/chat/:pseudo${path}`, { schema: body({}) }, async (req) => {
      const other = await otherPlayer(req.user.id, req.params.pseudo, SELF)
      await action(req.user.id, other, req.body)
      return thread(req.user.id, other)
    })

  // Not stored: it only reaches the other player if their chat is open, and never someone who blocked you.
  app.post<Target>('/api/chat/:pseudo/typing', async (req) => {
    const other = await otherPlayer(req.user.id, req.params.pseudo, SELF)
    if (!(await hasBlocked(other, req.user.id))) tell(other, { kind: 'typing', from: req.user.pseudo })
    return {}
  })
}
