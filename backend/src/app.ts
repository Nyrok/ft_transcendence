import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import { authRoutes } from './auth/routes.ts'
import { chatRoutes } from './chat/routes.ts'
import { dataRoutes } from './data/routes.ts'
import { friendRoutes } from './friends/routes.ts'
import { liveGameRoutes } from './games/liveRoutes.ts'
import { gameSocket } from './games/socket.ts'
import { registerResponses } from './http/respond.ts'
import { tournamentRoutes } from './tournaments/routes.ts'
import { avatarRoutes } from './users/avatarRoutes.ts'
import { userRoutes } from './users/routes.ts'

const JSON_BODY_LIMIT = 10_000

export const app = Fastify({ bodyLimit: JSON_BODY_LIMIT })

registerResponses(app)
app.decorateRequest('user')
await app.register(websocket)
for (const routes of [authRoutes, userRoutes, avatarRoutes, friendRoutes, chatRoutes, tournamentRoutes, dataRoutes, liveGameRoutes, gameSocket]) await app.register(routes)
