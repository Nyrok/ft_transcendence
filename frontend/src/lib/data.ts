// TODO: the live game is demo data until spectating real games exists (P2).
// Everything else comes from the backend.

export const cadences = [
  { id: 'bullet', name: 'Bullet', time: '1+0', minutes: 1, inc: 0 },
  { id: 'blitz', name: 'Blitz', time: '3+2', minutes: 3, inc: 2 },
  { id: 'rapide', name: 'Rapide', time: '10+0', minutes: 10, inc: 0 },
] as const
export type Cadence = (typeof cadences)[number]

// The only AI opponent. It plays and comments the game (see lib/commentary.ts).
export const coach = { name: 'GothamChess', avatar: '/coach.jpg', about: 'Il joue contre vous et commente chacun de vos coups.' }

export const resultLabel = { win: 'Victoire', loss: 'Défaite', draw: 'Nulle' } as const

export const reasonLabel: Record<string, string> = {
  checkmate: 'Échec et mat',
  stalemate: 'Pat',
  repetition: 'Triple répétition',
  material: 'Matériel insuffisant',
  fifty: 'Règle des 50 coups',
  resign: 'Abandon',
  agreement: 'Nulle acceptée',
  time: 'Temps écoulé',
}

/** "Rapide 10 min", "Blitz 3 min + 2 s". */
export function cadenceLabel(id: string) {
  const c = cadences.find((c) => c.id === id)
  return c ? `${c.name} ${c.minutes} min${c.inc ? ` + ${c.inc} s` : ''}` : id
}

// Opening used by the live game (spectator demo) and the home board.
export const liveGame = {
  white: { name: 'Hugo', elo: 1412 },
  black: { name: 'Nina', elo: 1395 },
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
}
