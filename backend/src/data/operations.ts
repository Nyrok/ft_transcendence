import { and, desc, eq, inArray, or } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { friendships, importedGames, tournamentPlayers, tournaments, users } from '../db/schema.ts'
import { isCadence, type CadenceId } from '../games/cadences.ts'
import { badRequest } from '../http/errors.ts'
import { gameStats } from '../users/profile.ts'
import { fetchPersonalGames } from './analytics.ts'
import { notifyAnalyticsUpdate } from './events.ts'
import { accountBundleToXml, gamesToCsv, serializeGames, type AccountBundle } from './formats.ts'
import type { DatasetKind, ExportFormat, ImportSummary, UnifiedGame } from './types.ts'
import { normalizeTags, parseAndValidateImport } from './validate.ts'

export type ListImportedQuery = {
  cadence?: string
  result?: string
  search?: string
  tag?: string
  page?: number
  pageSize?: number
}

export async function listImportedGames(userId: number, query: ListImportedQuery) {
  const rows = await db
    .select()
    .from(importedGames)
    .where(eq(importedGames.userId, userId))
    .orderBy(desc(importedGames.playedAt), desc(importedGames.id))

  const search = query.search?.trim().toLowerCase() ?? ''
  const tag = query.tag?.trim().toLowerCase() ?? ''
  const filtered = rows.filter((row) => {
    if (query.cadence && row.cadence !== query.cadence) return false
    if (query.result && row.result !== query.result) return false
    if (search && !row.opponent.toLowerCase().includes(search) && !row.tags.toLowerCase().includes(search) && !row.reason.toLowerCase().includes(search)) {
      return false
    }
    if (tag && !row.tags.toLowerCase().includes(tag)) return false
    return true
  })

  const pageSize = Math.min(100, Math.max(5, query.pageSize ?? 25))
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(totalPages, Math.max(1, query.page ?? 1))
  const slice = filtered.slice((page - 1) * pageSize, page * pageSize)

  const items: UnifiedGame[] = slice.map((row) => ({
    id: row.id,
    source: 'imported',
    opponent: row.opponent,
    color: row.color,
    cadence: row.cadence as CadenceId,
    result: row.result,
    reason: row.reason,
    moves: row.moves,
    movesCount: row.moves.trim() ? row.moves.trim().split(/\s+/).length : 0,
    delta: row.delta,
    tags: row.tags,
    date: row.playedAt,
  }))

  const allTags = [...new Set(rows.flatMap((r) => r.tags.split(',').map((t) => t.trim()).filter(Boolean)))].sort()

  return { items, total, page, pageSize, totalPages, tags: allTags }
}

export async function importUserGames(
  userId: number,
  options: { format: ExportFormat; content: string; dryRun?: boolean; skipInvalid?: boolean },
): Promise<ImportSummary> {
  const { totalRows, valid, errors } = parseAndValidateImport(options.format, options.content)
  const dryRun = Boolean(options.dryRun)
  const skipInvalid = Boolean(options.skipInvalid)

  if (dryRun) {
    return {
      dryRun: true,
      format: options.format,
      totalRows,
      validCount: valid.length,
      importedCount: 0,
      skippedCount: totalRows - valid.length,
      errors,
      preview: valid.slice(0, 15),
    }
  }

  if (errors.length > 0 && !skipInvalid) {
    return {
      dryRun: false,
      format: options.format,
      totalRows,
      validCount: valid.length,
      importedCount: 0,
      skippedCount: totalRows - valid.length,
      errors,
      preview: [],
    }
  }

  if (valid.length === 0) {
    throw badRequest('Aucune ligne valide à importer')
  }

  await db.transaction(async (tx) => {
    await tx.insert(importedGames).values(
      valid.map((row) => ({
        userId,
        opponent: row.opponent,
        color: row.color,
        cadence: row.cadence,
        result: row.result,
        reason: row.reason,
        moves: row.moves,
        delta: row.delta,
        tags: row.tags,
        playedAt: row.playedAt,
      })),
    )
  })

  notifyAnalyticsUpdate([userId], 'data_changed')

  return {
    dryRun: false,
    format: options.format,
    totalRows,
    validCount: valid.length,
    importedCount: valid.length,
    skippedCount: totalRows - valid.length,
    errors,
    preview: valid.slice(0, 15),
  }
}

function validateIds(ids: unknown): number[] {
  if (!Array.isArray(ids) || ids.length === 0) throw badRequest('Sélectionnez au moins une partie')
  if (ids.length > 500) throw badRequest('Maximum 500 parties par opération groupée')
  const parsed = ids.map((id) => Number(id))
  if (parsed.some((id) => !Number.isInteger(id) || id <= 0)) throw badRequest('Identifiants invalides')
  return [...new Set(parsed)]
}

export async function bulkDeleteImportedGames(userId: number, rawIds: unknown) {
  const ids = validateIds(rawIds)
  const deleted = await db.transaction(async (tx) =>
    tx
      .delete(importedGames)
      .where(and(eq(importedGames.userId, userId), inArray(importedGames.id, ids)))
      .returning({ id: importedGames.id }),
  )
  if (deleted.length > 0) notifyAnalyticsUpdate([userId], 'data_changed')
  return { deletedCount: deleted.length, deletedIds: deleted.map((d) => d.id) }
}

export type BulkUpdatePayload = {
  ids: unknown
  cadence?: string
  tags?: string
  addTag?: string
  removeTag?: string
}

export async function bulkUpdateImportedGames(userId: number, payload: BulkUpdatePayload) {
  const ids = validateIds(payload.ids)
  const hasCadence = payload.cadence !== undefined && payload.cadence !== ''
  const hasTags = payload.tags !== undefined
  const hasAddTag = payload.addTag !== undefined && payload.addTag.trim() !== ''
  const hasRemoveTag = payload.removeTag !== undefined && payload.removeTag.trim() !== ''

  if (!hasCadence && !hasTags && !hasAddTag && !hasRemoveTag) {
    throw badRequest('Spécifiez au moins une modification (cadence ou tags)')
  }
  if (hasCadence && !isCadence(payload.cadence)) throw badRequest('Cadence invalide')
  const replacementTags = hasTags ? normalizeTags(payload.tags) : null
  if (hasTags && replacementTags === null) throw badRequest('Tags invalides (100 caractères max)')

  const tagToAdd = hasAddTag ? payload.addTag!.trim() : ''
  const tagToRemove = hasRemoveTag ? payload.removeTag!.trim().toLowerCase() : ''

  const updatedIds = await db.transaction(async (tx) => {
    const existing = await tx
      .select()
      .from(importedGames)
      .where(and(eq(importedGames.userId, userId), inArray(importedGames.id, ids)))

    const done: number[] = []
    for (const row of existing) {
      let nextTags = hasTags ? replacementTags! : row.tags
      if (tagToAdd || tagToRemove) {
        const list = nextTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
        const filtered = tagToRemove ? list.filter((t) => t.toLowerCase() !== tagToRemove) : list
        if (tagToAdd && !filtered.some((t) => t.toLowerCase() === tagToAdd.toLowerCase())) filtered.push(tagToAdd)
        const normalized = normalizeTags(filtered)
        if (normalized === null) throw badRequest('Tags trop longs après modification (100 caractères max)')
        nextTags = normalized
      }
      await tx
        .update(importedGames)
        .set({
          cadence: hasCadence ? payload.cadence! : row.cadence,
          tags: nextTags,
        })
        .where(and(eq(importedGames.id, row.id), eq(importedGames.userId, userId)))
      done.push(row.id)
    }
    return done
  })

  if (updatedIds.length > 0) notifyAnalyticsUpdate([userId], 'data_changed')
  return { updatedCount: updatedIds.length, updatedIds }
}

export async function exportUserData(
  userId: number,
  pseudo: string,
  options: { format: ExportFormat; dataset: DatasetKind; ids?: number[] },
) {
  const exportedAt = new Date().toISOString()

  if (options.dataset === 'account') {
    const [me] = await db
      .select({ pseudo: users.pseudo, email: users.email, elo: users.elo, bestElo: users.bestElo, createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, userId))
    const stats = await gameStats(userId)
    const friendRows = await db
      .select({ requesterId: friendships.requesterId, addresseeId: friendships.addresseeId })
      .from(friendships)
      .where(and(eq(friendships.status, 'accepted'), or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId))))
    const friendIds = friendRows.map((f) => (f.requesterId === userId ? f.addresseeId : f.requesterId))
    const friendUsers = friendIds.length
      ? await db.select({ pseudo: users.pseudo }).from(users).where(inArray(users.id, friendIds))
      : []
    const tournamentRows = await db
      .select({
        id: tournaments.id,
        name: tournaments.name,
        cadence: tournaments.cadence,
        size: tournaments.size,
        status: tournaments.status,
        createdAt: tournaments.createdAt,
      })
      .from(tournamentPlayers)
      .innerJoin(tournaments, eq(tournaments.id, tournamentPlayers.tournamentId))
      .where(eq(tournamentPlayers.userId, userId))
    const allGames = await fetchPersonalGames(userId, 'all')

    const bundle: AccountBundle = {
      exportedAt,
      profile: me,
      stats: { ...stats, losses: stats.games - stats.wins - stats.draws },
      friends: friendUsers.map((u) => u.pseudo).sort(),
      tournaments: tournamentRows,
      games: allGames,
    }

    if (options.format === 'xml') {
      return {
        mime: 'application/xml; charset=utf-8',
        filename: `compte-${pseudo}-${exportedAt.slice(0, 10)}.xml`,
        body: accountBundleToXml(bundle),
      }
    }
    if (options.format === 'csv') {
      return {
        mime: 'text/csv; charset=utf-8',
        filename: `compte-${pseudo}-${exportedAt.slice(0, 10)}.csv`,
        body: gamesToCsv(allGames),
      }
    }
    return {
      mime: 'application/json; charset=utf-8',
      filename: `compte-${pseudo}-${exportedAt.slice(0, 10)}.json`,
      body: JSON.stringify(bundle, null, 2) + '\n',
    }
  }

  let list = await fetchPersonalGames(userId, options.dataset)
  if (options.ids && options.ids.length > 0) {
    const idSet = new Set(options.ids)
    list = list.filter((g) => g.source === 'imported' && idSet.has(g.id))
  }

  const serialized = serializeGames(list, options.format, { user: pseudo, dataset: options.dataset, exportedAt })
  return {
    mime: serialized.mime,
    filename: `parties-${options.dataset}-${exportedAt.slice(0, 10)}.${serialized.ext}`,
    body: serialized.body,
  }
}
