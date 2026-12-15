import type { Tx } from '../db/client.ts'

// Filled by tournaments/matches.ts, which depends on this module and not the other way round.
export const tournamentHooks: {
  matchInfo?: (match: number) => Promise<{ players: [number, number]; cadence: string } | undefined>
  matchWon?: (tx: Tx, match: number, winner: number, game: number) => Promise<void>
} = {}
