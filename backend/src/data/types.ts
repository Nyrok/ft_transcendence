import type { CadenceId } from '../games/cadences.ts'

export const REASONS = ['checkmate', 'stalemate', 'repetition', 'material', 'fifty', 'resign', 'agreement', 'time'] as const
export type GameReason = (typeof REASONS)[number]

export const RESULTS = ['win', 'loss', 'draw'] as const
export type GameOutcome = (typeof RESULTS)[number]

export const COLORS = ['w', 'b'] as const
export type PieceColor = (typeof COLORS)[number]

export const EXPORT_FORMATS = ['json', 'csv', 'xml'] as const
export type ExportFormat = (typeof EXPORT_FORMATS)[number]

export const REPORT_FORMATS = ['pdf', 'csv', 'json', 'xml'] as const
export type ReportFormat = (typeof REPORT_FORMATS)[number]

export const DATASETS = ['all', 'ranked', 'ai', 'imported', 'account'] as const
export type DatasetKind = (typeof DATASETS)[number]

export type AnalyticsScope = 'personal' | 'platform'
export type GameSource = 'ranked' | 'ai' | 'imported'
export type AnalyticsSource = 'all' | GameSource

export type AnalyticsFilters = {
  scope: AnalyticsScope
  source: AnalyticsSource
  from?: string
  to?: string
  cadence?: CadenceId
  result?: GameOutcome
  color?: PieceColor
  opponent?: string
  tag?: string
}

export type UnifiedGame = {
  id: number
  source: GameSource
  opponent: string
  white?: string
  black?: string
  color: PieceColor
  cadence: CadenceId
  result: GameOutcome
  reason: string
  moves: string
  movesCount: number
  delta: number
  tags: string
  date: string
}

export type EloPoint = {
  date: string
  elo: number
  delta: number
  opponent: string
  cadence: CadenceId
  result: GameOutcome
  source: GameSource
}

export type ActivityPoint = {
  bucket: string
  total: number
  wins: number
  draws: number
  losses: number
}

export type CadenceStat = {
  cadence: CadenceId
  games: number
  wins: number
  draws: number
  losses: number
  winRate: number
  avgMoves: number
  netDelta: number
}

export type ColorStat = {
  color: PieceColor
  games: number
  wins: number
  draws: number
  losses: number
  winRate: number
}

export type ReasonStat = {
  reason: string
  count: number
  share: number
}

export type OpponentStat = {
  opponent: string
  games: number
  wins: number
  draws: number
  losses: number
  netDelta: number
}

export type AnalyticsReport = {
  scope: AnalyticsScope
  source: AnalyticsSource
  filters: AnalyticsFilters
  live: {
    onlinePlayers: number
    activeGames: number
    queuedPlayers: number
    updatedAt: string
  }
  kpis: {
    totalGames: number
    wins: number
    draws: number
    losses: number
    winRate: number
    avgMoves: number
    netDelta: number
    currentElo: number
    bestElo: number
    currentStreak: { type: GameOutcome | 'none'; count: number }
    bestWinStreak: number
    rankedCount: number
    aiCount: number
    importedCount: number
    activeUsers?: number
    tournamentsCount?: number
  }
  eloSeries: EloPoint[]
  activitySeries: ActivityPoint[]
  outcomeBreakdown: { wins: number; draws: number; losses: number }
  byCadence: CadenceStat[]
  byColor: ColorStat[]
  byReason: ReasonStat[]
  topOpponents: OpponentStat[]
  recentGames: UnifiedGame[]
}

export type ValidatedImportRow = {
  opponent: string
  color: PieceColor
  cadence: CadenceId
  result: GameOutcome
  reason: GameReason
  moves: string
  delta: number
  tags: string
  playedAt: string
}

export type ValidationError = {
  row: number
  field: string
  message: string
}

export type ImportSummary = {
  dryRun: boolean
  format: ExportFormat
  totalRows: number
  validCount: number
  importedCount: number
  skippedCount: number
  errors: ValidationError[]
  preview: ValidatedImportRow[]
}
