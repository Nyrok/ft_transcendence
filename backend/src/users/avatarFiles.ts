import { mkdirSync } from 'node:fs'
import { readFile, unlink, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { users } from '../db/schema.ts'

const UPLOADS = process.env.UPLOADS_DIR ?? fileURLToPath(new URL('../../uploads', import.meta.url))
mkdirSync(UPLOADS, { recursive: true })

export const AVATAR_MAX = 2 * 1024 * 1024
const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }
const FILE_NAME = /^\d+-[a-f0-9]{16}\.(png|jpg|webp)$/

export const avatarUrl = (file: string | null) => (file ? `/api/avatars/${file}` : null)

// Read from the first bytes: the browser's Content-Type is not trusted.
export function imageType(data: Buffer): keyof typeof MIME | undefined {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'jpg'
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') return 'webp'
}

export async function readAvatar(name: string) {
  const match = FILE_NAME.exec(name)
  const data = match && (await readFile(join(UPLOADS, name)).catch(() => null))
  return match && data ? { data, mime: MIME[match[1] as keyof typeof MIME] } : null
}

export async function saveAvatar(userId: number, data: Buffer, type: keyof typeof MIME) {
  const file = `${userId}-${randomBytes(8).toString('hex')}.${type}`
  await writeFile(join(UPLOADS, file), data)
  await setAvatar(userId, file)
}

export async function setAvatar(userId: number, file: string | null) {
  const [old] = await db.select({ avatar: users.avatar }).from(users).where(eq(users.id, userId))
  await db.update(users).set({ avatar: file }).where(eq(users.id, userId))
  if (old.avatar) await unlink(join(UPLOADS, old.avatar)).catch(() => {})
}
