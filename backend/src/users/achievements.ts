import type { PlayerFacts } from './playerFacts.ts'

type Rule = { id: string; title: string; description: string; target: number; progress: (facts: PlayerFacts) => number }

const ELO_GOAL = 1300

const RULES: Rule[] = [
  { id: 'first-game', title: 'Premier coup', description: 'Jouer une partie classée', target: 1, progress: (f) => f.games },
  { id: 'ten-games', title: 'Habitué', description: 'Jouer 10 parties classées', target: 10, progress: (f) => f.games },
  { id: 'first-win', title: 'Première victoire', description: 'Gagner une partie classée', target: 1, progress: (f) => f.wins },
  { id: 'streak', title: 'Série de 3', description: 'Gagner 3 parties classées d’affilée', target: 3, progress: (f) => f.bestStreak },
  { id: 'mate', title: 'Échec et mat', description: 'Gagner par échec et mat', target: 1, progress: (f) => f.mates },
  { id: 'quick-mate', title: 'Mat express', description: 'Mater en 20 coups ou moins', target: 1, progress: (f) => f.quickMates },
  { id: 'elo', title: `${ELO_GOAL} ELO`, description: `Atteindre ${ELO_GOAL} ELO`, target: ELO_GOAL, progress: (f) => f.bestElo },
  { id: 'tournament', title: 'Champion', description: 'Gagner un tournoi', target: 1, progress: (f) => f.tournamentsWon },
  { id: 'friends', title: 'Entouré', description: 'Avoir 3 amis', target: 3, progress: (f) => f.friends },
  { id: 'coach', title: 'Élève', description: 'Battre GothamChess', target: 1, progress: (f) => f.coachWins },
]

export function achievements(facts: PlayerFacts) {
  return RULES.map(({ progress, ...rule }) => {
    const current = Math.min(rule.target, Math.max(0, progress(facts)))
    return { ...rule, current, unlocked: current >= rule.target }
  })
}
