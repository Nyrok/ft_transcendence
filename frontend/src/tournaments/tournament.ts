import type { Person } from '../friends/friend'

export type TournamentStatus = 'open' | 'running' | 'done'

export type Summary = { id: number; name: string; cadence: string; size: number; status: TournamentStatus; winner: string | null; players: number; joined: boolean }
export type Match = { id: number; round: number; slot: number; a: string | null; b: string | null; winner: string | null; mine: boolean }
export type Detail = Omit<Summary, 'players'> & { creator: string; players: Person[]; matches: Match[] }

export const statusLabel: Record<TournamentStatus, string> = { open: 'Inscriptions ouvertes', running: 'En cours', done: 'Terminé' }

export const roundName = (matches: number) => (matches === 1 ? 'Finale' : matches === 2 ? 'Demi-finales' : 'Quarts de finale')
