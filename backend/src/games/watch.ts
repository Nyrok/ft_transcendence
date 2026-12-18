import { isPlaying, liveGames, send, stopWatching, watching } from './registry.ts'
import { snapshot } from './snapshot.ts'

export function watch(userId: number, gameId: unknown) {
  const game = liveGames().find((live) => live.id === gameId)
  if (!game || isPlaying(userId)) return send(userId, { t: 'error', message: 'Partie indisponible' })
  stopWatching(userId)
  game.watchers.add(userId)
  watching.set(userId, game)
  send(userId, snapshot(game, userId))
}
