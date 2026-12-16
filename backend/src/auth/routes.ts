import type { FastifyPluginAsync } from 'fastify'
import { and, isNull, or } from 'drizzle-orm'
import { db, isDuplicate, sameText } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { conflict, HttpError } from '../http/errors.ts'
import { sendNull } from '../http/respond.ts'
import { body } from '../http/schemas.ts'
import { profile } from '../users/profile.ts'
import { checkPassword, hashPassword } from './passwords.ts'
import { check } from './rules.ts'
import { closeSession, openSession, sessionUser } from './sessions.ts'

type Signup = { pseudo: string; email: string; password: string }
type Login = { pseudo: string; password: string }

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: Signup }>('/api/signup', { schema: body({ pseudo: 'string', email: 'string', password: 'string' }) }, async (req, reply) => {
    const { pseudo, email, password } = req.body
    check({ pseudo, email, password })
    const created = await db
      .insert(users)
      .values({ pseudo, email, password: await hashPassword(password) })
      .returning({ id: users.id })
      .catch((e) => (isDuplicate(e) ? null : Promise.reject(e)))
    if (!created) throw conflict('Ce pseudo ou cet email est déjà utilisé')
    await openSession(reply, created[0].id)
    return profile(created[0].id)
  })

  // `pseudo` is what was typed in the login field: a pseudo or an email.
  app.post<{ Body: Login }>('/api/login', { schema: body({ pseudo: 'string', password: 'string' }) }, async (req, reply) => {
    const { pseudo, password } = req.body
    const [user] = await db
      .select({ id: users.id, password: users.password })
      .from(users)
      .where(and(or(sameText(users.pseudo, pseudo), sameText(users.email, pseudo)), isNull(users.deletedAt)))
    if (!user || !(await checkPassword(password, user.password))) throw new HttpError(401, 'Identifiant ou mot de passe incorrect')
    await openSession(reply, user.id)
    return profile(user.id)
  })

  app.post('/api/logout', async (req, reply) => {
    await closeSession(reply, req.headers.cookie)
    return {}
  })

  // 200 with null when logged out keeps the browser console clean.
  app.get('/api/me', async (req, reply) => {
    const user = await sessionUser(req.headers.cookie)
    return user ? profile(user.id) : sendNull(reply)
  })
}
