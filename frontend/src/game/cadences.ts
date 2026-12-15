import { Flame, Timer, Zap } from 'lucide-react'

// Same ids as backend/src/games/cadences.ts.
export const cadences = [
  { id: 'bullet', name: 'Bullet', minutes: 1, increment: 0, icon: Zap },
  { id: 'blitz', name: 'Blitz', minutes: 3, increment: 2, icon: Flame },
  { id: 'rapide', name: 'Rapide', minutes: 10, increment: 0, icon: Timer },
] as const

export type Cadence = (typeof cadences)[number]
export type CadenceId = Cadence['id']

export const DEFAULT_CADENCE: CadenceId = 'rapide'

export const findCadence = (id: string | null) => cadences.find((cadence) => cadence.id === id) ?? cadences.find((cadence) => cadence.id === DEFAULT_CADENCE)!

export const timeLabel = (cadence: Cadence) => `${cadence.minutes} min${cadence.increment ? ` + ${cadence.increment} s` : ''}`

export function cadenceLabel(id: string) {
  const cadence = cadences.find((c) => c.id === id)
  return cadence ? `${cadence.name} ${timeLabel(cadence)}` : id
}

export const cadenceOptions = cadences.map((cadence) => ({ id: cadence.id, label: timeLabel(cadence), sub: cadence.name, icon: cadence.icon }))
