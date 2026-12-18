import { EventEmitter } from 'node:events'
import { active, queue, sockets } from '../games/registry.ts'

export type AnalyticsEvent = {
  kind: 'game_finished' | 'data_changed'
  userIds?: number[]
  at: string
}

const bus = new EventEmitter()
bus.setMaxListeners(200)

export function liveMetrics() {
  return {
    onlinePlayers: sockets.size,
    activeGames: Math.floor(active.size / 2),
    queuedPlayers: queue.size,
    updatedAt: new Date().toISOString(),
  }
}

export function notifyAnalyticsUpdate(userIds: number[] | undefined, kind: AnalyticsEvent['kind']) {
  bus.emit('update', { kind, userIds, at: new Date().toISOString() } satisfies AnalyticsEvent)
}

export function subscribeAnalytics(listener: (event: AnalyticsEvent) => void) {
  bus.on('update', listener)
  return () => {
    bus.off('update', listener)
  }
}
