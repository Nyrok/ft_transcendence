import { lastSeen } from '../auth/sessions.ts'
import { isConnected, isPlaying } from '../games/registry.ts'

const ONLINE_MS = 30_000

export type Status = 'playing' | 'online' | 'offline'
export const STATUS_ORDER: Record<Status, number> = { playing: 0, online: 1, offline: 2 }

export function statusOf(userId: number): Status {
  if (isPlaying(userId)) return 'playing'
  const recentlySeen = Date.now() - (lastSeen.get(userId) ?? 0) < ONLINE_MS
  return isConnected(userId) || recentlySeen ? 'online' : 'offline'
}
