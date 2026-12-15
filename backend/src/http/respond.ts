import type { FastifyError, FastifyInstance, FastifyReply } from 'fastify'
import { HttpError } from './errors.ts'

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Requête invalide',
  404: 'Introuvable',
  413: 'Requête trop volumineuse',
  415: 'Format non accepté',
}

// Every error leaves the API as { error: string } with its status.
export function registerResponses(app: FastifyInstance) {
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: DEFAULT_MESSAGES[404] }))

  app.setErrorHandler((err: FastifyError | HttpError, _req, reply) => {
    if (err instanceof HttpError) return reply.code(err.status).send({ error: err.message })
    const status = err.statusCode && err.statusCode < 500 ? err.statusCode : 500
    if (status === 500) console.error(err)
    reply.code(status).send({ error: DEFAULT_MESSAGES[status] ?? (status === 500 ? 'Erreur serveur' : DEFAULT_MESSAGES[400]) })
  })
}

// Fastify sends an empty body for null: the client expects JSON.
export const sendNull = (reply: FastifyReply) => reply.type('application/json').send('null')
