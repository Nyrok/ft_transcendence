import { mkdirSync } from 'node:fs'
import { readFile, unlink, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { and, eq, ne } from 'drizzle-orm'
import { checkPassword, db, hashPassword, isDuplicate, profile, rules, sessionToken, sessionUser } from './db.ts'
import { sessions, users } from './schema.ts'
import { json, readBody, type Route } from './http.ts'

export const UPLOADS = process.env.UPLOADS_DIR ?? fileURLToPath(new URL('../uploads', import.meta.url))
mkdirSync(UPLOADS, { recursive: true })

export const AVATAR_MAX = 2 * 1024 * 1024

/** Image type from the first bytes of the file: the browser's Content-Type is not trusted. */
function imageType(data: Buffer): 'png' | 'jpg' | 'webp' | undefined {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'jpg'
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') return 'webp'
}
const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }
const FILE = /^\d+-[a-f0-9]{16}\.(png|jpg|webp)$/

/** Raw request body, or null past `max` bytes. */
async function readRaw(req: IncomingMessage, max: number) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > max) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

/** Replaces the user's avatar file (null = back to the default) and deletes the old one. */
async function setAvatar(id: number, file: string | null) {
  const [old] = await db.select({ avatar: users.avatar }).from(users).where(eq(users.id, id))
  await db.update(users).set({ avatar: file }).where(eq(users.id, id))
  if (old.avatar) await unlink(join(UPLOADS, old.avatar)).catch(() => {})
}

/** GET /api/avatars/<file>: avatar images, for logged-in users. */
export async function serveAvatar(req: IncomingMessage, res: ServerResponse, name: string) {
  if (!(await sessionUser(req))) return json(res, 401, { error: 'Connexion requise' })
  const m = FILE.exec(name)
  const data = m && (await readFile(join(UPLOADS, name)).catch(() => null))
  if (!m || !data) return json(res, 404, { error: 'Introuvable' })
  res
    .writeHead(200, {
      'Content-Type': MIME[m[1] as keyof typeof MIME],
      'X-Content-Type-Options': 'nosniff',
      // A new upload gets a new file name, so the old one can be cached for good.
      'Cache-Control': 'private, max-age=31536000, immutable',
    })
    .end(data)
}

export const profileRoutes: Record<string, Route> = {
  async 'POST /api/profile'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const b = await readBody(req)
    if (!b) return json(res, 400, { error: 'Requête invalide' })
    if (!rules.pseudo(b.pseudo)) return json(res, 400, { error: 'Pseudo : 3 à 20 caractères, lettres, chiffres ou _' })
    if (!rules.email(b.email)) return json(res, 400, { error: 'Adresse email invalide' })
    // The unique indexes decide whether the pseudo or the email is taken.
    const taken = await db
      .update(users)
      .set({ pseudo: b.pseudo as string, email: b.email as string })
      .where(eq(users.id, me.id))
      .then(
        () => false,
        (e) => (isDuplicate(e) ? true : Promise.reject(e)),
      )
    if (taken) return json(res, 409, { error: 'Ce pseudo ou cet email est déjà utilisé' })
    json(res, 200, await profile(me.id))
  },

  // Other sessions are closed: a stolen session does not survive a password change.
  async 'POST /api/profile/password'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const b = await readBody(req)
    if (!b || typeof b.current !== 'string') return json(res, 400, { error: 'Requête invalide' })
    if (!rules.password(b.password)) return json(res, 400, { error: 'Mot de passe : 8 caractères minimum, dont 1 chiffre' })
    const [{ password }] = await db.select({ password: users.password }).from(users).where(eq(users.id, me.id))
    if (!(await checkPassword(b.current, password))) return json(res, 403, { error: 'Mot de passe actuel incorrect' })
    const hash = await hashPassword(b.password as string)
    await db.update(users).set({ password: hash }).where(eq(users.id, me.id))
    await db.delete(sessions).where(and(eq(sessions.userId, me.id), ne(sessions.token, sessionToken(req) ?? '')))
    json(res, 200, await profile(me.id))
  },

  // Body: the image bytes as they are (Content-Type image/*), not a multipart form.
  async 'POST /api/avatar'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const data = await readRaw(req, AVATAR_MAX)
    if (!data) return json(res, 413, { error: 'Image trop lourde : 2 Mo maximum' })
    const type = imageType(data)
    if (!type) return json(res, 415, { error: 'Format accepté : PNG, JPEG ou WebP' })
    const file = `${me.id}-${randomBytes(8).toString('hex')}.${type}`
    await writeFile(join(UPLOADS, file), data)
    await setAvatar(me.id, file)
    json(res, 200, await profile(me.id))
  },

  async 'POST /api/avatar/remove'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    await setAvatar(me.id, null)
    json(res, 200, await profile(me.id))
  },
}
