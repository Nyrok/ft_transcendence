import { EventEmitter } from 'node:events'

// What a player's open chat is told as it happens. `from` is the other player's pseudo.
export type ChatEvent = { kind: 'message' | 'read' | 'typing'; from: string }

const bus = new EventEmitter()
bus.setMaxListeners(0)

export const tell = (userId: number, event: ChatEvent) => void bus.emit(String(userId), event)

export function listen(userId: number, listener: (event: ChatEvent) => void) {
  bus.on(String(userId), listener)
  return () => void bus.off(String(userId), listener)
}
