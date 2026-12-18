import { request } from '../../api/request'
import type { CadenceId } from '../../game/cadences'

export type ExportFormat = 'json' | 'csv' | 'xml'
export type ReportFormat = 'pdf' | 'csv' | 'json' | 'xml'
export type DatasetKind = 'all' | GameSource | 'account'
export type AnalyticsScope = 'personal' | 'platform'
export type GameSource = 'ranked' | 'ai' | 'imported'
export type AnalyticsSource = 'all' | GameSource
export type GameOutcome = 'win' | 'loss' | 'draw'
export type PieceColor = 'w' | 'b'

export type AnalyticsFilters = {
  scope: AnalyticsScope
  source: AnalyticsSource
  from: string
  to: string
  cadence: '' | CadenceId
  result: '' | GameOutcome
  color: '' | PieceColor
  opponent: string
  tag: string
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
  filters: Partial<AnalyticsFilters>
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

export type ImportedGamesPage = {
  items: UnifiedGame[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  tags: string[]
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
  preview: {
    opponent: string
    color: PieceColor
    cadence: CadenceId
    result: GameOutcome
    reason: string
    moves: string
    delta: number
    tags: string
    playedAt: string
  }[]
}

export const defaultFilters: AnalyticsFilters = {
  scope: 'personal',
  source: 'all',
  from: '',
  to: '',
  cadence: '',
  result: '',
  color: '',
  opponent: '',
  tag: '',
}

function toQuery(params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v))
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

export function analyticsQuery(filters: AnalyticsFilters) {
  return toQuery({
    scope: filters.scope,
    source: filters.scope === 'platform' ? 'ranked' : filters.source,
    from: filters.from,
    to: filters.to,
    cadence: filters.cadence,
    result: filters.result,
    color: filters.scope === 'personal' ? filters.color : '',
    opponent: filters.opponent.trim(),
    tag: filters.tag.trim(),
  })
}

export const fetchAnalytics = (filters: AnalyticsFilters) => request<AnalyticsReport>(`/api/analytics${analyticsQuery(filters)}`)

export const fetchImportedGames = (params: { cadence?: string; result?: string; search?: string; tag?: string; page?: number; pageSize?: number }) =>
  request<ImportedGamesPage>(`/api/data/games${toQuery(params)}`)

export const importGames = (payload: { format: ExportFormat; content: string; dryRun?: boolean; skipInvalid?: boolean }) =>
  request<ImportSummary>('/api/data/import', payload)

export const saveAiGame = (payload: { cadence: CadenceId; color: PieceColor; moves: string; flagged?: PieceColor }) => request<{ id: number }>('/api/data/ai-games', payload)

export const bulkUpdateGames = (payload: { ids: number[]; cadence?: string; tags?: string; addTag?: string; removeTag?: string }) =>
  request<{ updatedCount: number; updatedIds: number[] }>('/api/data/bulk/update', payload)

export const bulkDeleteGames = (ids: number[]) => request<{ deletedCount: number; deletedIds: number[] }>('/api/data/bulk/delete', { ids })

async function triggerDownload(url: string, fallbackName: string) {
  const res = await fetch(url)
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(data?.error ?? 'Téléchargement impossible')
  }
  const disposition = res.headers.get('content-disposition') ?? ''
  const nameMatch = disposition.match(/filename="([^"]+)"/)
  const filename = nameMatch ? nameMatch[1] : fallbackName
  const blob = await res.blob()
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

export function downloadAnalyticsReport(filters: AnalyticsFilters, format: ReportFormat) {
  const qs = analyticsQuery(filters)
  const sep = qs ? '&' : '?'
  return triggerDownload(`/api/analytics/export${qs}${sep}format=${format}`, `rapport-analytique.${format}`)
}

export function downloadDataExport(options: { format: ExportFormat; dataset: DatasetKind; ids?: number[] }) {
  const qs = toQuery({
    format: options.format,
    dataset: options.dataset,
    ids: options.ids && options.ids.length > 0 ? options.ids.join(',') : undefined,
  })
  return triggerDownload(`/api/data/export${qs}`, `export-${options.dataset}.${options.format}`)
}

export function subscribeAnalyticsStream(onUpdate: () => void, onStatus: (live: boolean) => void) {
  const source = new EventSource('/api/analytics/stream')
  source.addEventListener('ready', () => onStatus(true))
  source.addEventListener('update', () => {
    onStatus(true)
    onUpdate()
  })
  source.onerror = () => onStatus(false)
  return () => source.close()
}

export function sampleImportPayload(format: ExportFormat) {
  const rows = [
    {
      opponent: 'kasparov',
      color: 'w',
      cadence: 'blitz',
      result: 'win',
      reason: 'checkmate',
      delta: 16,
      moves: 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#',
      date: '2026-12-12 18:15:00',
      tags: 'ouverture, tournoi',
    },
    {
      opponent: 'magnus',
      color: 'b',
      cadence: 'rapide',
      result: 'draw',
      reason: 'agreement',
      delta: 1,
      moves: 'd4 d5 c4 e6 Nc3 Nf6',
      date: '2026-12-14 20:30:00',
      tags: 'entrainement',
    },
    {
      opponent: 'hikaru',
      color: 'w',
      cadence: 'bullet',
      result: 'loss',
      reason: 'time',
      delta: -12,
      moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4',
      date: '2026-12-16 14:45:00',
      tags: 'sicilienne, entrainement',
    },
  ]

  if (format === 'json') return JSON.stringify({ games: rows }, null, 2)
  if (format === 'csv') {
    const header = 'opponent,color,cadence,result,reason,delta,moves,date,tags'
    const lines = rows.map((r) => `${r.opponent},${r.color},${r.cadence},${r.result},${r.reason},${r.delta},"${r.moves}",${r.date},"${r.tags}"`)
    return [header, ...lines].join('\n')
  }
  const items = rows
    .map(
      (r) =>
        `    <game>\n` +
        `      <date>${r.date}</date>\n` +
        `      <opponent>${r.opponent}</opponent>\n` +
        `      <color>${r.color}</color>\n` +
        `      <cadence>${r.cadence}</cadence>\n` +
        `      <result>${r.result}</result>\n` +
        `      <reason>${r.reason}</reason>\n` +
        `      <delta>${r.delta}</delta>\n` +
        `      <moves>${r.moves}</moves>\n` +
        `      <tags>${r.tags}</tags>\n` +
        `    </game>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<chessData>\n  <games>\n${items}\n  </games>\n</chessData>`
}

export const formatShortDate = (value: string) =>
  new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
