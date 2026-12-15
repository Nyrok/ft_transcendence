import type { Result } from './game.ts'

const K = 32

export function eloDelta(white: number, black: number, result: Result) {
  const expected = 1 / (1 + 10 ** ((black - white) / 400))
  const score = result === 'w' ? 1 : result === 'd' ? 0.5 : 0
  return Math.round(K * (score - expected))
}
