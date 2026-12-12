import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { randomBytes } from 'node:crypto'
import { SESSION_MS, checkPassword, db, hashPassword, profile, rules, sessionToken, sessionUser } from './db.ts'
import { attachGames } from './games.ts'

// TODO: plain node:http while the team picks the backend framework (P1); routes stay the same.

function json(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers }).end(JSON.stringify(body))
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 10_000) return null
  }
  try {
    const body = JSON.parse(raw)
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null
  } catch {
    return null
  }
}

// TODO: add `Secure` to the cookie once the HTTPS reverse proxy is in place (P1).
function startSession(res: ServerResponse, userId: number) {
  const token = randomBytes(32).toString('hex')
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, Date.now() + SESSION_MS)
  json(res, 200, profile(userId), {
    'Set-Cookie': `sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}`,
  })
}

const routes: Record<string, (req: IncomingMessage, res: ServerResponse) => unknown> = {
  async 'POST /api/signup'(req, res) {
    const b = await readBody(req)
    if (!b) return json(res, 400, { error: 'Requête invalide' })
    if (!rules.pseudo(b.pseudo)) return json(res, 400, { error: 'Pseudo : 3 à 20 caractères, lettres, chiffres ou _' })
    if (!rules.email(b.email)) return json(res, 400, { error: 'Adresse email invalide' })
    if (!rules.password(b.password)) return json(res, 400, { error: 'Mot de passe : 8 caractères minimum, dont 1 chiffre' })
    const hash = await hashPassword(b.password as string)
    // Check and insert with no await in between: atomic on the single Node thread.
    if (db.prepare('SELECT 1 FROM users WHERE pseudo = ? OR email = ?').get(b.pseudo as string, b.email as string))
      return json(res, 409, { error: 'Ce pseudo ou cet email est déjà utilisé' })
    const { lastInsertRowid } = db
      .prepare('INSERT INTO users (pseudo, email, password) VALUES (?, ?, ?)')
      .run(b.pseudo as string, b.email as string, hash)
    startSession(res, Number(lastInsertRowid))
  },

  async 'POST /api/login'(req, res) {
    const b = await readBody(req)
    if (!b || typeof b.pseudo !== 'string' || typeof b.password !== 'string') return json(res, 400, { error: 'Requête invalide' })
    const user = db.prepare('SELECT id, password FROM users WHERE pseudo = ?').get(b.pseudo) as { id: number; password: string } | undefined
    if (!user || !(await checkPassword(b.password, user.password))) return json(res, 401, { error: 'Pseudo ou mot de passe incorrect' })
    startSession(res, user.id)
  },

  'POST /api/logout'(req, res) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(sessionToken(req) ?? '')
    json(res, 200, {}, { 'Set-Cookie': 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' })
  },

  // 200 with null when logged out, so the browser console stays clean on every page load.
  'GET /api/me'(req, res) {
    const user = sessionUser(req)
    json(res, 200, user ? profile(user.id) : null)
  },

  'GET /api/leaderboard'(req, res) {
    if (!sessionUser(req)) return json(res, 401, { error: 'Connexion requise' })
    json(res, 200, db.prepare('SELECT pseudo, elo FROM users ORDER BY elo DESC, pseudo LIMIT 20').all())
  },
}

export const server = createServer(async (req, res) => {
  const route = routes[`${req.method} ${new URL(req.url ?? '/', 'http://x').pathname}`]
  try {
    if (route) await route(req, res)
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
