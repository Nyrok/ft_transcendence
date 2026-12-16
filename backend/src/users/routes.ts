import type { FastifyPluginAsync } from 'fastify'
import { desc, eq, isNull } from 'drizzle-orm'
import { checkPassword, hashPassword } from '../auth/passwords.ts'
import { check } from '../auth/rules.ts'
import { closeOtherSessions, closeSession } from '../auth/sessions.ts'
import { db, isDuplicate } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { conflict, forbidden } from '../http/errors.ts'
import { requireUser } from '../http/requireUser.ts'
import { body } from '../http/schemas.ts'
import { avatarUrl } from './avatarFiles.ts'
import { deleteAccount } from './deleteAccount.ts'
import { findPlayer } from './players.ts'
import { profile } from './profile.ts'
import { publicProfile } from './publicProfile.ts'

export const userRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)

  app.post<{ Body: { pseudo: string; email: string } }>('/api/profile', { schema: body({ pseudo: 'string', email: 'string' }) }, async (req) => {
    const { pseudo, email } = req.body
    check({ pseudo, email })
    const taken = await db
      .update(users)
      .set({ pseudo, email })
      .where(eq(users.id, req.user.id))
      .then(
        () => false,
        (e) => (isDuplicate(e) ? true : Promise.reject(e)),
      )
    if (taken) throw conflict('Ce pseudo ou cet email est déjà utilisé')
    return profile(req.user.id)
  })

  app.post<{ Body: { current: string; password: string } }>('/api/profile/password', { schema: body({ current: 'string', password: 'string' }) }, async (req) => {
    const { current, password } = req.body
    check({ password })
    const [stored] = await db.select({ password: users.password }).from(users).where(eq(users.id, req.user.id))
    if (!(await checkPassword(current, stored.password))) throw forbidden('Mot de passe actuel incorrect')
    await db.update(users).set({ password: await hashPassword(password) }).where(eq(users.id, req.user.id))
    // A stolen session does not survive a password change.
    await closeOtherSessions(req.user.id, req.headers.cookie)
    return profile(req.user.id)
  })

  app.post<{ Body: { password: string } }>('/api/account/delete', { schema: body({ password: 'string' }) }, async (req, reply) => {
    await deleteAccount(req.user.id, req.body.password)
    await closeSession(reply, req.headers.cookie)
    return {}
  })

  app.get<{ Params: { pseudo: string } }>('/api/players/:pseudo', async (req) => publicProfile(req.user.id, await findPlayer(req.params.pseudo)))

  app.get('/api/leaderboard', async () => {
    const rows = await db.select({ pseudo: users.pseudo, elo: users.elo, avatar: users.avatar }).from(users).where(isNull(users.deletedAt)).orderBy(desc(users.elo), users.pseudo).limit(20)
    return rows.map((row) => ({ ...row, avatar: avatarUrl(row.avatar) }))
  })
}
