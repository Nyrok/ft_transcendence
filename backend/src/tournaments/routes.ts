import type { FastifyPluginAsync } from 'fastify'
import { db } from '../db/client.ts'
import { isCadence } from '../games/cadences.ts'
import { badRequest, notFound } from '../http/errors.ts'
import { requireUser } from '../http/requireUser.ts'
import { sendNull } from '../http/respond.ts'
import { body } from '../http/schemas.ts'
import { findTournament } from './find.ts'
import './matches.ts'
import { create, join, leave, whileOpen } from './registration.ts'
import { tournamentDetail, tournamentList } from './views.ts'

const SIZES = [4, 8]
type NewTournament = { name: string; cadence: string; size: number }

export const tournamentRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)

  app.get('/api/tournaments', (req) => tournamentList(req.user.id))

  app.get<{ Querystring: { id?: string } }>('/api/tournaments/detail', async (req) => {
    const tournament = await findTournament(db, Number(req.query.id))
    if (!tournament) throw notFound('Tournoi introuvable')
    return tournamentDetail(tournament, req.user.id)
  })

  app.post<{ Body: NewTournament }>('/api/tournaments', { schema: body({ name: 'string', cadence: 'string', size: 'integer' }) }, async (req) => {
    const name = req.body.name.trim()
    if (name.length < 3 || name.length > 40) throw badRequest('Nom du tournoi : 3 à 40 caractères')
    if (!isCadence(req.body.cadence)) throw badRequest('Cadence inconnue')
    if (!SIZES.includes(req.body.size)) throw badRequest('Un tournoi compte 4 ou 8 joueurs')
    return tournamentDetail(await create(name, req.body.cadence, req.body.size, req.user.id), req.user.id)
  })

  const actions = { join, leave }
  for (const [name, action] of Object.entries(actions))
    app.post<{ Body: { id: number } }>(`/api/tournaments/${name}`, { schema: body({ id: 'integer' }) }, async (req, reply) => {
      await whileOpen(req.body.id, req.user.id, action)
      // Leaving as the last player removes the tournament.
      const tournament = await findTournament(db, req.body.id)
      return tournament ? tournamentDetail(tournament, req.user.id) : sendNull(reply)
    })
}
