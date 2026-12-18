import type { FastifyPluginAsync } from 'fastify'
import { requireUser } from '../http/requireUser.ts'
import { liveGames } from './registry.ts'

export const liveGameRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)

  app.get('/api/games/live', async () =>
    liveGames().map((game) => ({
      id: game.id,
      cadence: game.cadence,
      white: game.players.w,
      black: game.players.b,
      moves: game.chess.history().length,
      watchers: game.watchers.size,
    })),
  )
}
