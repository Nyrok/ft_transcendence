// TODO: demo data until the API exists (users P4, stats/tournaments P5, live games P2).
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

export const leaderboard = [
  { name: 'Hugo', elo: 1412 },
  { name: 'Nina', elo: 1395 },
  { name: 'Léa', elo: 1284 },
  { name: 'Alex_64', elo: 1248 },
  { name: 'Camille', elo: 1186 },
]

export const stats = { games: 42, wins: 24, draws: 6, losses: 12, best: 1286, month: +86 }

export const history = [
  { opponent: 'Léa', result: 'Victoire', cadence: 'Blitz 3+2', date: 'Hier' },
  { opponent: 'IA · Niveau 2', result: 'Victoire', cadence: 'Rapide 10+0', date: 'Lun.' },
  { opponent: 'Hugo', result: 'Défaite', cadence: 'Bullet 1+0', date: 'Dim.' },
  { opponent: 'Camille', result: 'Nulle', cadence: 'Blitz 3+2', date: 'Sam.' },
]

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
