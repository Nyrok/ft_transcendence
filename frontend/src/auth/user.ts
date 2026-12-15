export type GameRecord = {
  id: number
  opponent: string
  cadence: string
  reason: string
  date: string
  result: 'win' | 'loss' | 'draw'
  delta: number
}

export type User = {
  id: number
  pseudo: string
  email: string
  elo: number
  avatar: string | null
  stats: { games: number; wins: number; draws: number; losses: number; best: number }
  history: GameRecord[]
}
