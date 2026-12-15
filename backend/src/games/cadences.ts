// Seconds of base time and of increment. Same ids as frontend/src/game/cadences.ts.
export const CADENCES = { bullet: [60, 0], blitz: [180, 2], rapide: [600, 0] } as const
export type CadenceId = keyof typeof CADENCES

export const isCadence = (value: unknown): value is CadenceId => typeof value === 'string' && value in CADENCES
