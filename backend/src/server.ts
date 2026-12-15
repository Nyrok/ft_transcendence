import { createServer, type ServerResponse } from 'node:http'
import { randomBytes } from 'node:crypto'
import { desc, eq, or } from 'drizzle-orm'
import { SESSION_MS, avatarUrl, checkPassword, db, hashPassword, isDuplicate, profile, rules, same, sessionToken, sessionUser } from './db.ts'
import { sessions, users } from './schema.ts'
import { attachGames } from './games.ts'
import { friendRoutes } from './friends.ts'
import { profileRoutes, serveAvatar } from './profile.ts'
import { tournamentRoutes } from './tournaments.ts'
import { json, readBody, type Route } from './http.ts'

// TODO: plain node:http while the team picks the backend framework (P1); routes stay the same.

// Set by docker-compose, where the reverse proxy serves HTTPS. Plain HTTP in local dev.
const SECURE = process.env.COOKIE_SECURE ? ' Secure;' : ''

async function startSession(res: ServerResponse, userId: number) {
  const token = randomBytes(32).toString('hex')
  await db.insert(sessions).values({ token, userId, expiresAt: Date.now() + SESSION_MS })
  json(res, 200, await profile(userId), {
    'Set-Cookie': `sid=${token}; HttpOnly;${SECURE} SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}`,
  })
}

const routes: Record<string, Route> = {
  async 'POST /api/signup'(req, res) {
    const b = await readBody(req)
    if (!b) return json(res, 400, { error: 'Requête invalide' })
    if (!rules.pseudo(b.pseudo)) return json(res, 400, { error: 'Pseudo : 3 à 20 caractères, lettres, chiffres ou _' })
    if (!rules.email(b.email)) return json(res, 400, { error: 'Adresse email invalide' })
    if (!rules.password(b.password)) return json(res, 400, { error: 'Mot de passe : 8 caractères minimum, dont 1 chiffre' })
    const password = await hashPassword(b.password as string)
    // The unique indexes decide, so two signups at the same instant cannot both pass.
    const created = await db
      .insert(users)
      .values({ pseudo: b.pseudo as string, email: b.email as string, password })
      .returning({ id: users.id })
      .catch((e) => (isDuplicate(e) ? null : Promise.reject(e)))
    if (!created) return json(res, 409, { error: 'Ce pseudo ou cet email est déjà utilisé' })
    await startSession(res, created[0].id)
  },

  async 'POST /api/login'(req, res) {
    const b = await readBody(req)
    if (!b || typeof b.pseudo !== 'string' || typeof b.password !== 'string') return json(res, 400, { error: 'Requête invalide' })
    // `pseudo` carries what the user typed in the login field: a pseudo or an email.
    const [user] = await db
      .select({ id: users.id, password: users.password })
      .from(users)
      .where(or(same(users.pseudo, b.pseudo), same(users.email, b.pseudo)))
    if (!user || !(await checkPassword(b.password, user.password))) return json(res, 401, { error: 'Identifiant ou mot de passe incorrect' })
    await startSession(res, user.id)
  },

  async 'POST /api/logout'(req, res) {
    await db.delete(sessions).where(eq(sessions.token, sessionToken(req) ?? ''))
    json(res, 200, {}, { 'Set-Cookie': `sid=; HttpOnly;${SECURE} SameSite=Lax; Path=/; Max-Age=0` })
  },

  // 200 with null when logged out, so the browser console stays clean on every page load.
  async 'GET /api/me'(req, res) {
    const user = await sessionUser(req)
    json(res, 200, user ? await profile(user.id) : null)
  },

  async 'GET /api/leaderboard'(req, res) {
    if (!(await sessionUser(req))) return json(res, 401, { error: 'Connexion requise' })
    const rows = await db.select({ pseudo: users.pseudo, elo: users.elo, avatar: users.avatar }).from(users).orderBy(desc(users.elo), users.pseudo).limit(20)
    json(res, 200, rows.map((r) => ({ ...r, avatar: avatarUrl(r.avatar) })))
  },

  ...friendRoutes,
  ...profileRoutes,
  ...tournamentRoutes,
}

export const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://x').pathname
  const route = routes[`${req.method} ${path}`]
  try {
    if (route) await route(req, res)
    else if (req.method === 'GET' && path.startsWith('/api/avatars/')) await serveAvatar(req, res, path.slice('/api/avatars/'.length))
    else json(res, 404, { error: 'Introuvable' })
  } catch (e) {
    console.error(e)
    if (!res.headersSent) json(res, 500, { error: 'Erreur serveur' })
  }
})
attachGames(server)

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000)
  server.listen(port, () => console.log(`API on http://localhost:${port}`))
}
