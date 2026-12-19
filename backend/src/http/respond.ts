import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { HttpError } from './errors.ts'

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Requête invalide',
  404: 'Introuvable',
  413: 'Requête trop volumineuse',
  415: 'Format non accepté',
}

// Chrome logs every 4xx in red: the web client asks to read refusals from a 200.
const refuse = (req: FastifyRequest, reply: FastifyReply, status: number, error: string) =>
  reply.code(req.headers['x-quiet-errors'] ? 200 : status).send({ error })

// Every error leaves the API as { error: string }.
export function registerResponses(app: FastifyInstance) {
  app.setNotFoundHandler((req, reply) => refuse(req, reply, 404, DEFAULT_MESSAGES[404]))

  app.setErrorHandler((err: FastifyError | HttpError, req, reply) => {
    if (err instanceof HttpError) return refuse(req, reply, err.status, err.message)
    if (err.statusCode && err.statusCode < 500) return refuse(req, reply, err.statusCode, DEFAULT_MESSAGES[err.statusCode] ?? DEFAULT_MESSAGES[400])
    console.error(err)
    reply.code(500).send({ error: 'Erreur serveur' })
  })
}

// Fastify sends an empty body for null: the client expects JSON.
export const sendNull = (reply: FastifyReply) => reply.type('application/json').send('null')
