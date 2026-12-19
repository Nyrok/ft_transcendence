import type { PlayerFacts } from './playerFacts.ts'

const XP = { game: 10, win: 20, draw: 5 }
const STEP = 100 // each level takes 100 XP more than the one before

// Level n starts at STEP * n * (n - 1) / 2 XP: 0, 100, 300, 600…
const levelStart = (level: number) => (STEP * level * (level - 1)) / 2

export function progression(facts: PlayerFacts) {
  const xp = facts.games * XP.game + facts.wins * XP.win + facts.draws * XP.draw
  let level = 1
  while (xp >= levelStart(level + 1)) level++
  return { level, xp, from: levelStart(level), to: levelStart(level + 1) }
}
