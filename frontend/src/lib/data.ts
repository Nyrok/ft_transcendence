// TODO: demo data until the API covers it (friends P4, tournaments P5, live games P2).
// Accounts, ELO, stats, history and leaderboard come from the backend.
export const ONLINE = 1284

export const cadences = [
  { id: 'bullet', name: 'Bullet', time: '1+0', minutes: 1, inc: 0, hint: 'Intense' },
  { id: 'blitz', name: 'Blitz', time: '3+2', minutes: 3, inc: 2, hint: 'Le bon compromis' },
  { id: 'rapide', name: 'Rapide', time: '10+0', minutes: 10, inc: 0, hint: 'Prenez le temps' },
] as const
export type Cadence = (typeof cadences)[number]

export const aiLevels = [
  { level: 1, name: 'Débutant', elo: 800 },
  { level: 2, name: 'Club', elo: 1000 },
  { level: 3, name: 'Confirmé', elo: 1200 },
]

export const friends = [
  { name: 'Léa', elo: 1284, status: 'Disponible' },
  { name: 'Hugo', elo: 1412, status: 'En partie' },
  { name: 'Camille', elo: 1186, status: 'Disponible' },
  { name: 'Nina', elo: 1395, status: 'Hors ligne' },
]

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

export function cadenceLabel(id: string) {
  const c = cadences.find((c) => c.id === id)
  return c ? `${c.name} ${c.time}` : id
}

export const tournament = {
  name: 'L’arène du campus',
  when: 'Aujourd’hui à 18:30',
  cadence: 'Blitz 3+2 · 60 minutes',
  players: 64,
}

// Opening used by the live game (spectator demo) and the home board.
export const liveGame = {
  white: { name: 'Hugo', elo: 1412 },
  black: { name: 'Nina', elo: 1395 },
  spectators: 128,
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
}

export const features = [
  { title: 'Jouer en ligne', text: 'Bullet, Blitz ou Rapide : un adversaire de votre niveau en quelques secondes.' },
  { title: 'S’entraîner contre l’IA', text: 'Trois niveaux pour tester une ouverture ou rejouer une finale, sans pression.' },
  { title: 'Jouer entre amis', text: 'Discutez, invitez en un clic et suivez qui est en ligne ou en partie.' },
  { title: 'Vivre les tournois', text: 'Inscrivez-vous, suivez le tableau et regardez les parties du club en direct.' },
]
