import type { FastifyRequest } from 'fastify'
import { sessionUser } from '../auth/sessions.ts'
import type { Player } from '../users/players.ts'
import { unauthorized } from './errors.ts'

declare module 'fastify' {
  interface FastifyRequest {
    user: Player
  }
}

export async function requireUser(req: FastifyRequest) {
  const user = await sessionUser(req.headers.cookie)
  if (!user) throw unauthorized()
  req.user = user
}
