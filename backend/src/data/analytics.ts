import { desc, eq, isNull, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { aiGames, games, importedGames, tournaments, users } from '../db/schema.ts'
import { CADENCES, isCadence, type CadenceId } from '../games/cadences.ts'
import { badRequest } from '../http/errors.ts'
import { AI_NAME } from './aiGames.ts'
import { liveMetrics } from './events.ts'
import type {
  ActivityPoint,
  AnalyticsFilters,
  AnalyticsReport,
  CadenceStat,
  ColorStat,
  EloPoint,
  GameOutcome,
  OpponentStat,
  PieceColor,
  ReasonStat,
  UnifiedGame,
} from './types.ts'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const CADENCE_IDS = Object.keys(CADENCES) as CadenceId[]

export function parseAnalyticsFilters(query: Record<string, string | undefined>): AnalyticsFilters {
  const scope = query.scope === 'platform' ? 'platform' : 'personal'
  const rawSource = query.source
  const source =
    scope === 'platform'
      ? 'ranked'
      : rawSource === 'ranked' || rawSource === 'ai' || rawSource === 'imported' || rawSource === 'all'
        ? rawSource
        : 'all'

  const from = query.from?.trim() || undefined
  const to = query.to?.trim() || undefined
  if (from && !DATE_RE.test(from)) throw badRequest('Date de début invalide (AAAA-MM-JJ)')
  if (to && !DATE_RE.test(to)) throw badRequest('Date de fin invalide (AAAA-MM-JJ)')
  if (from && to && from > to) throw badRequest('La date de début doit précéder la date de fin')

  const cadence = query.cadence?.trim() || undefined
  if (cadence && !isCadence(cadence)) throw badRequest('Cadence invalide')

  const result = query.result?.trim() || undefined
  if (result && result !== 'win' && result !== 'loss' && result !== 'draw') throw badRequest('Résultat invalide')

  const color = query.color?.trim() || undefined
  if (color && color !== 'w' && color !== 'b') throw badRequest('Couleur invalide')

  const opponent = query.opponent?.trim() || undefined
  const tag = query.tag?.trim() || undefined

  return {
    scope,
    source,
    from,
    to,
    cadence: cadence as CadenceId | undefined,
    result: result as GameOutcome | undefined,
    color: color as PieceColor | undefined,
    opponent,
    tag,
  }
}

const countPlies = (moves: string) => (moves.trim() ? moves.trim().split(/\s+/).length : 0)

export async function fetchPersonalGames(userId: number, source: AnalyticsFilters['source']): Promise<UnifiedGame[]> {
  const list: UnifiedGame[] = []

  if (source === 'all' || source === 'ranked') {
    const { rows } = await db.execute<{
      id: number
      opponent: string
      color: PieceColor
      cadence: CadenceId
      result: GameOutcome
      reason: string
      moves: string
      delta: number
      date: string
    }>(sql`
      SELECT g.id,
             o.pseudo AS opponent,
             CASE WHEN g.white_id = ${userId} THEN 'w' ELSE 'b' END AS color,
             g.cadence,
             CASE WHEN g.result = 'd' THEN 'draw'
                  WHEN (g.result = 'w') = (g.white_id = ${userId}) THEN 'win' ELSE 'loss' END AS result,
             g.reason,
             g.moves,
             CASE WHEN g.white_id = ${userId} THEN g.white_delta ELSE g.black_delta END AS delta,
             g.ended_at::text AS date
      FROM games g
      JOIN users o ON o.id = CASE WHEN g.white_id = ${userId} THEN g.black_id ELSE g.white_id END
      WHERE ${userId} IN (g.white_id, g.black_id)
      ORDER BY g.ended_at ASC, g.id ASC`)

    for (const row of rows) {
      list.push({
        id: Number(row.id),
        source: 'ranked',
        opponent: row.opponent,
        color: row.color,
        cadence: row.cadence,
        result: row.result,
        reason: row.reason,
        moves: row.moves,
        movesCount: countPlies(row.moves),
        delta: Number(row.delta),
        tags: '',
        date: row.date,
      })
    }
  }

  if (source === 'all' || source === 'ai') {
    const rows = await db.select().from(aiGames).where(eq(aiGames.userId, userId)).orderBy(aiGames.endedAt, aiGames.id)

    for (const row of rows) {
      list.push({
        id: row.id,
        source: 'ai',
        opponent: AI_NAME,
        color: row.color,
        cadence: row.cadence as CadenceId,
        result: row.result,
        reason: row.reason,
        moves: row.moves,
        movesCount: countPlies(row.moves),
        delta: 0,
        tags: '',
        date: row.endedAt,
      })
    }
  }

  if (source === 'all' || source === 'imported') {
    const rows = await db
      .select()
      .from(importedGames)
      .where(eq(importedGames.userId, userId))
      .orderBy(importedGames.playedAt, importedGames.id)

    for (const row of rows) {
      list.push({
        id: row.id,
        source: 'imported',
        opponent: row.opponent,
        color: row.color,
        cadence: row.cadence as CadenceId,
        result: row.result,
        reason: row.reason,
        moves: row.moves,
        movesCount: countPlies(row.moves),
        delta: row.delta,
        tags: row.tags,
        date: row.playedAt,
      })
    }
  }

  list.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
  return list
}

async function fetchPlatformGames(): Promise<UnifiedGame[]> {
  const { rows } = await db.execute<{
    id: number
    white: string
    black: string
    cadence: CadenceId
    raw_result: 'w' | 'b' | 'd'
    reason: string
    moves: string
    white_delta: number
    date: string
  }>(sql`
    SELECT g.id,
           w.pseudo AS white,
           b.pseudo AS black,
           g.cadence,
           g.result AS raw_result,
           g.reason,
           g.moves,
           g.white_delta,
           g.ended_at::text AS date
    FROM games g
    JOIN users w ON w.id = g.white_id
    JOIN users b ON b.id = g.black_id
    ORDER BY g.ended_at ASC, g.id ASC`)

  return rows.map((row) => ({
    id: Number(row.id),
    source: 'ranked',
    opponent: `${row.white} vs ${row.black}`,
    white: row.white,
    black: row.black,
    color: 'w',
    cadence: row.cadence,
    result: row.raw_result === 'w' ? 'win' : row.raw_result === 'b' ? 'loss' : 'draw',
    reason: row.reason,
    moves: row.moves,
    movesCount: countPlies(row.moves),
    delta: Number(row.white_delta),
    tags: '',
    date: row.date,
  }))
}

function matchesFilters(game: UnifiedGame, filters: AnalyticsFilters) {
  const day = game.date.slice(0, 10)
  if (filters.from && day < filters.from) return false
  if (filters.to && day > filters.to) return false
  if (filters.cadence && game.cadence !== filters.cadence) return false
  if (filters.result && game.result !== filters.result) return false
  if (filters.scope === 'personal' && filters.color && game.color !== filters.color) return false
  if (filters.opponent && !game.opponent.toLowerCase().includes(filters.opponent.toLowerCase())) return false
  if (filters.tag && !game.tags.toLowerCase().includes(filters.tag.toLowerCase())) return false
  return true
}

function computeStreaks(chronological: UnifiedGame[]) {
  let bestWinStreak = 0
  let runningWins = 0
  for (const g of chronological) {
    if (g.result === 'win') {
      runningWins++
      if (runningWins > bestWinStreak) bestWinStreak = runningWins
    } else {
      runningWins = 0
    }
  }
  if (chronological.length === 0) return { currentStreak: { type: 'none' as const, count: 0 }, bestWinStreak: 0 }
  const lastType = chronological[chronological.length - 1].result
  let count = 0
  for (let i = chronological.length - 1; i >= 0 && chronological[i].result === lastType; i--) count++
  return { currentStreak: { type: lastType, count }, bestWinStreak }
}

function buildActivitySeries(chronological: UnifiedGame[]): ActivityPoint[] {
  const map = new Map<string, ActivityPoint>()
  for (const g of chronological) {
    const bucket = g.date.slice(0, 10)
    const entry = map.get(bucket) ?? { bucket, total: 0, wins: 0, draws: 0, losses: 0 }
    entry.total++
    if (g.result === 'win') entry.wins++
    else if (g.result === 'draw') entry.draws++
    else entry.losses++
    map.set(bucket, entry)
  }
  return [...map.values()].sort((a, b) => a.bucket.localeCompare(b.bucket))
}

function buildCadenceStats(list: UnifiedGame[]): CadenceStat[] {
  return CADENCE_IDS.map((cadence) => {
    const subset = list.filter((g) => g.cadence === cadence)
    const wins = subset.filter((g) => g.result === 'win').length
    const draws = subset.filter((g) => g.result === 'draw').length
    const losses = subset.length - wins - draws
    const totalMoves = subset.reduce((sum, g) => sum + g.movesCount, 0)
    const netDelta = subset.reduce((sum, g) => sum + g.delta, 0)
    return {
      cadence,
      games: subset.length,
      wins,
      draws,
      losses,
      winRate: subset.length ? Math.round((wins / subset.length) * 100) : 0,
      avgMoves: subset.length ? Math.round((totalMoves / subset.length) * 10) / 10 : 0,
      netDelta,
    }
  })
}

function buildColorStats(list: UnifiedGame[]): ColorStat[] {
  return (['w', 'b'] as const).map((color) => {
    const subset = list.filter((g) => g.color === color)
    const wins = subset.filter((g) => g.result === 'win').length
    const draws = subset.filter((g) => g.result === 'draw').length
    const losses = subset.length - wins - draws
    return {
      color,
      games: subset.length,
      wins,
      draws,
      losses,
      winRate: subset.length ? Math.round((wins / subset.length) * 100) : 0,
    }
  })
}

function buildReasonStats(list: UnifiedGame[]): ReasonStat[] {
  const counts = new Map<string, number>()
  for (const g of list) counts.set(g.reason, (counts.get(g.reason) ?? 0) + 1)
  return [...counts.entries()]
    .map(([reason, count]) => ({
      reason,
      count,
      share: list.length ? Math.round((count / list.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason))
}

function buildTopOpponents(list: UnifiedGame[], scope: AnalyticsFilters['scope']): OpponentStat[] {
  const map = new Map<string, OpponentStat>()
  for (const g of list) {
    const names = scope === 'platform' && g.white && g.black ? [g.white, g.black] : [g.opponent]
    for (const name of names) {
      const entry = map.get(name) ?? { opponent: name, games: 0, wins: 0, draws: 0, losses: 0, netDelta: 0 }
      entry.games++
      if (scope === 'personal') {
        if (g.result === 'win') entry.wins++
        else if (g.result === 'draw') entry.draws++
        else entry.losses++
        entry.netDelta += g.delta
      } else {
        const isWhite = name === g.white
        const won = (isWhite && g.result === 'win') || (!isWhite && g.result === 'loss')
        if (g.result === 'draw') entry.draws++
        else if (won) entry.wins++
        else entry.losses++
        entry.netDelta += isWhite ? g.delta : -g.delta
      }
      map.set(name, entry)
    }
  }
  return [...map.values()].sort((a, b) => b.games - a.games || b.wins - a.wins).slice(0, 6)
}

// Reconstructs true historical ELO after each ranked game by walking backward from current ELO.
function buildPersonalEloSeries(allRanked: UnifiedGame[], filtered: UnifiedGame[], currentElo: number): EloPoint[] {
  const rankedEloById = new Map<number, number>()
  let cursor = currentElo
  for (let i = allRanked.length - 1; i >= 0; i--) {
    const g = allRanked[i]
    rankedEloById.set(g.id, cursor)
    cursor -= g.delta
  }

  let running = 1200
  if (filtered.length > 0 && filtered[0].source === 'ranked') {
    const firstElo = rankedEloById.get(filtered[0].id)
    if (firstElo !== undefined) running = firstElo - filtered[0].delta
  }

  return filtered.map((g) => {
    const elo = g.source === 'ranked' ? (rankedEloById.get(g.id) ?? running + g.delta) : running + g.delta
    running = elo
    return {
      date: g.date,
      elo,
      delta: g.delta,
      opponent: g.opponent,
      cadence: g.cadence,
      result: g.result,
      source: g.source,
    }
  })
}

function buildPlatformTrendSeries(filtered: UnifiedGame[]): EloPoint[] {
  let cumulative = 0
  return filtered.map((g) => {
    cumulative += 1
    return {
      date: g.date,
      elo: cumulative,
      delta: g.delta,
      opponent: g.opponent,
      cadence: g.cadence,
      result: g.result,
      source: g.source,
    }
  })
}

export async function buildAnalyticsReport(userId: number, filters: AnalyticsFilters): Promise<AnalyticsReport> {
  const live = liveMetrics()

  if (filters.scope === 'platform') {
    const allPlatform = await fetchPlatformGames()
    const filtered = allPlatform.filter((g) => matchesFilters(g, filters))
    const activePlayers = await db.select({ elo: users.elo }).from(users).where(isNull(users.deletedAt)).orderBy(desc(users.elo))
    const allTournaments = await db.select({ id: tournaments.id }).from(tournaments)

    const wins = filtered.filter((g) => g.result === 'win').length
    const draws = filtered.filter((g) => g.result === 'draw').length
    const losses = filtered.length - wins - draws
    const totalMoves = filtered.reduce((sum, g) => sum + g.movesCount, 0)
    const avgElo = activePlayers.length ? Math.round(activePlayers.reduce((sum, u) => sum + u.elo, 0) / activePlayers.length) : 1200
    const bestElo = activePlayers.length ? activePlayers[0].elo : 1200
    const { currentStreak, bestWinStreak } = computeStreaks(filtered)

    return {
      scope: 'platform',
      source: 'ranked',
      filters,
      live,
      kpis: {
        totalGames: filtered.length,
        wins,
        draws,
        losses,
        winRate: filtered.length ? Math.round((wins / filtered.length) * 100) : 0,
        avgMoves: filtered.length ? Math.round((totalMoves / filtered.length) * 10) / 10 : 0,
        netDelta: filtered.reduce((sum, g) => sum + Math.abs(g.delta), 0),
        currentElo: avgElo,
        bestElo,
        currentStreak,
        bestWinStreak,
        rankedCount: filtered.length,
        aiCount: 0,
        importedCount: 0,
        activeUsers: activePlayers.length,
        tournamentsCount: allTournaments.length,
      },
      eloSeries: buildPlatformTrendSeries(filtered),
      activitySeries: buildActivitySeries(filtered),
      outcomeBreakdown: { wins, draws, losses },
      byCadence: buildCadenceStats(filtered),
      byColor: [],
      byReason: buildReasonStats(filtered),
      topOpponents: buildTopOpponents(filtered, 'platform'),
      recentGames: [...filtered].reverse().slice(0, 100),
    }
  }

  const [me] = await db.select({ elo: users.elo, bestElo: users.bestElo }).from(users).where(eq(users.id, userId))
  const allPersonal = await fetchPersonalGames(userId, filters.source)
  const allRanked = allPersonal.filter((g) => g.source === 'ranked')
  const filtered = allPersonal.filter((g) => matchesFilters(g, filters))

  const wins = filtered.filter((g) => g.result === 'win').length
  const draws = filtered.filter((g) => g.result === 'draw').length
  const losses = filtered.length - wins - draws
  const totalMoves = filtered.reduce((sum, g) => sum + g.movesCount, 0)
  const netDelta = filtered.reduce((sum, g) => sum + g.delta, 0)
  const { currentStreak, bestWinStreak } = computeStreaks(filtered)

  return {
    scope: 'personal',
    source: filters.source,
    filters,
    live,
    kpis: {
      totalGames: filtered.length,
      wins,
      draws,
      losses,
      winRate: filtered.length ? Math.round((wins / filtered.length) * 100) : 0,
      avgMoves: filtered.length ? Math.round((totalMoves / filtered.length) * 10) / 10 : 0,
      netDelta,
      currentElo: me?.elo ?? 1200,
      bestElo: me?.bestElo ?? 1200,
      currentStreak,
      bestWinStreak,
      rankedCount: filtered.filter((g) => g.source === 'ranked').length,
      aiCount: filtered.filter((g) => g.source === 'ai').length,
      importedCount: filtered.filter((g) => g.source === 'imported').length,
    },
    // Games against the computer have no ELO: they would only draw flat steps.
    eloSeries: buildPersonalEloSeries(allRanked, filtered.filter((g) => g.source !== 'ai'), me?.elo ?? 1200),
    activitySeries: buildActivitySeries(filtered),
    outcomeBreakdown: { wins, draws, losses },
    byCadence: buildCadenceStats(filtered),
    byColor: buildColorStats(filtered),
    byReason: buildReasonStats(filtered),
    topOpponents: buildTopOpponents(filtered, 'personal'),
    recentGames: [...filtered].reverse().slice(0, 100),
  }
}
