import type { FastifyPluginAsync } from 'fastify'
import { notFound, unsupportedMedia } from '../http/errors.ts'
import { requireUser } from '../http/requireUser.ts'
import { AVATAR_MAX, imageType, readAvatar, saveAvatar, setAvatar } from './avatarFiles.ts'
import { profile } from './profile.ts'

export const avatarRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)
  app.addContentTypeParser('*', { parseAs: 'buffer' }, (_req, data, done) => done(null, data))

  // The body is the image itself, not a multipart form.
  app.post<{ Body: Buffer }>('/api/avatar', { bodyLimit: AVATAR_MAX }, async (req) => {
    const type = Buffer.isBuffer(req.body) ? imageType(req.body) : undefined
    if (!type) throw unsupportedMedia('Format accepté : PNG, JPEG ou WebP')
    await saveAvatar(req.user.id, req.body, type)
    return profile(req.user.id)
  })

  app.post('/api/avatar/remove', async (req) => {
    await setAvatar(req.user.id, null)
    return profile(req.user.id)
  })

  app.get<{ Params: { file: string } }>('/api/avatars/:file', async (req, reply) => {
    const avatar = await readAvatar(req.params.file)
    if (!avatar) throw notFound('Introuvable')
    // A new upload gets a new name, so a file never changes.
    return reply
      .headers({ 'Content-Type': avatar.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=31536000, immutable' })
      .send(avatar.data)
  })
}
