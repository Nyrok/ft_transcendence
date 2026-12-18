// Filled by chat/invites.ts, which depends on this module and not the other way round.
export const challengeHooks: {
  info?: (challenge: number) => Promise<{ players: [number, number]; cadence: string } | undefined>
  started?: (challenge: number) => Promise<void>
} = {}
