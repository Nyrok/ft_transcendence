import { Chess } from 'chess.js'
import { isCadence } from '../games/cadences.ts'
import { badRequest } from '../http/errors.ts'
import { parseCsvRecords, parseXmlRecords } from './formats.ts'
import {
  EXPORT_FORMATS,
  REASONS,
  type ExportFormat,
  type GameOutcome,
  type GameReason,
  type PieceColor,
  type ValidatedImportRow,
  type ValidationError,
} from './types.ts'

export const MAX_IMPORT_ROWS = 500
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024

const REASON_SET = new Set<string>(REASONS)

export const isExportFormat = (value: unknown): value is ExportFormat => typeof value === 'string' && (EXPORT_FORMATS as readonly string[]).includes(value)

function normalizeColor(raw: unknown): PieceColor | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim().toLowerCase()
  if (value === 'w' || value === 'white' || value === 'blanc' || value === 'blancs') return 'w'
  if (value === 'b' || value === 'black' || value === 'noir' || value === 'noirs') return 'b'
  return null
}

function normalizeOutcome(raw: unknown): GameOutcome | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim().toLowerCase()
  if (value === 'win' || value === 'w' || value === 'victoire') return 'win'
  if (value === 'loss' || value === 'l' || value === 'defeat' || value === 'défaite' || value === 'defaite') return 'loss'
  if (value === 'draw' || value === 'd' || value === 'nulle') return 'draw'
  return null
}

function normalizeReason(raw: unknown): GameReason | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim().toLowerCase()
  return REASON_SET.has(value) ? (value as GameReason) : null
}

function normalizeDate(raw: unknown): string | null {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return new Date().toISOString().replace('T', ' ').slice(0, 19)
  }
  const text = String(raw).trim()
  const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? `${text}T12:00:00Z`
    : /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)
      ? `${text.replace(' ', 'T')}Z`
      : text
  const parsed = new Date(isoCandidate)
  if (Number.isNaN(parsed.getTime())) return null
  const year = parsed.getUTCFullYear()
  if (year < 2000 || year > 2100) return null
  return parsed.toISOString().replace('T', ' ').slice(0, 19)
}

export function normalizeTags(raw: unknown): string | null {
  if (raw === undefined || raw === null) return ''
  if (typeof raw !== 'string' && !Array.isArray(raw)) return null
  const parts = (Array.isArray(raw) ? raw.map(String) : raw.split(','))
    .map((tag) => tag.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  const unique = [...new Set(parts)]
  const joined = unique.join(', ')
  if (joined.length > 100) return null
  return joined
}

function validateMoves(raw: unknown): { ok: true; moves: string } | { ok: false; message: string } {
  if (raw === undefined || raw === null) return { ok: true, moves: '' }
  if (typeof raw !== 'string') return { ok: false, message: 'Les coups doivent être une chaîne SAN' }
  const cleaned = raw.trim().replace(/\s+/g, ' ')
  if (!cleaned) return { ok: true, moves: '' }
  const tokens = cleaned.split(' ')
  if (tokens.length > 300) return { ok: false, message: 'Trop de coups (maximum 300 demi-coups)' }
  const chess = new Chess()
  for (let i = 0; i < tokens.length; i++) {
    try {
      const played = chess.move(tokens[i])
      if (!played) return { ok: false, message: `Coup illégal #${i + 1} (${tokens[i]})` }
    } catch {
      return { ok: false, message: `Coup illégal #${i + 1} (${tokens[i]})` }
    }
  }
  return { ok: true, moves: chess.history().join(' ') }
}

function extractRawRecords(format: ExportFormat, content: string): Record<string, unknown>[] {
  if (format === 'json') {
    let parsed: unknown
    try {
      parsed = JSON.parse(content)
    } catch {
      throw badRequest('JSON invalide : impossible de lire le fichier')
    }
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { games?: unknown }).games)
        ? (parsed as { games: unknown[] }).games
        : null
    if (!list) throw badRequest('Le JSON doit contenir un tableau ou un objet { games: [...] }')
    return list.map((item) => (item && typeof item === 'object' && !Array.isArray(item) ? (item as Record<string, unknown>) : {}))
  }
  if (format === 'csv') {
    try {
      return parseCsvRecords(content)
    } catch (err) {
      throw badRequest(err instanceof Error ? err.message : 'CSV invalide')
    }
  }
  try {
    return parseXmlRecords(content)
  } catch (err) {
    throw badRequest(err instanceof Error ? err.message : 'XML invalide')
  }
}

function readField(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    if (key in record && record[key] !== undefined) return record[key]
    const lower = key.toLowerCase()
    for (const [k, v] of Object.entries(record)) {
      if (k.toLowerCase() === lower && v !== undefined) return v
    }
  }
  return undefined
}

export function parseAndValidateImport(format: ExportFormat, content: string) {
  if (!content.trim()) throw badRequest('Le contenu à importer est vide')
  const rawRecords = extractRawRecords(format, content)
  if (rawRecords.length === 0) throw badRequest('Aucune partie trouvée dans le fichier')
  if (rawRecords.length > MAX_IMPORT_ROWS) throw badRequest(`Maximum ${MAX_IMPORT_ROWS} parties par import`)

  const valid: ValidatedImportRow[] = []
  const errors: ValidationError[] = []

  rawRecords.forEach((record, index) => {
    const row = index + 1
    const rowErrors: ValidationError[] = []
    const fail = (field: string, message: string) => rowErrors.push({ row, field, message })

    const rawOpponent = readField(record, 'opponent', 'adversaire')
    const opponent = typeof rawOpponent === 'string' ? rawOpponent.trim() : ''
    if (!opponent || opponent.length > 40) fail('opponent', 'Adversaire requis (1 à 40 caractères)')

    const color = normalizeColor(readField(record, 'color', 'couleur'))
    if (!color) fail('color', 'Couleur invalide (w ou b)')

    const rawCadence = String(readField(record, 'cadence') ?? '')
      .trim()
      .toLowerCase()
    if (!isCadence(rawCadence)) fail('cadence', 'Cadence invalide (bullet, blitz ou rapide)')

    const result = normalizeOutcome(readField(record, 'result', 'resultat'))
    if (!result) fail('result', 'Résultat invalide (win, loss ou draw)')

    const reason = normalizeReason(readField(record, 'reason', 'raison'))
    if (!reason) fail('reason', `Raison invalide (${REASONS.join(', ')})`)

    const rawDelta = readField(record, 'delta')
    let delta = 0
    if (rawDelta !== undefined && rawDelta !== null && String(rawDelta).trim() !== '') {
      const parsedDelta = Number(rawDelta)
      if (!Number.isInteger(parsedDelta) || parsedDelta < -100 || parsedDelta > 100) {
        fail('delta', 'Delta ELO invalide (entier entre -100 et 100)')
      } else {
        delta = parsedDelta
      }
    }

    const playedAt = normalizeDate(readField(record, 'date', 'playedAt', 'played_at'))
    if (!playedAt) fail('date', 'Date invalide (ex. 2026-12-15 ou ISO 8601)')

    const tags = normalizeTags(readField(record, 'tags'))
    if (tags === null) fail('tags', 'Tags invalides (100 caractères max)')

    const movesCheck = validateMoves(readField(record, 'moves', 'coups'))
    if (!movesCheck.ok) fail('moves', movesCheck.message)

    if (rowErrors.length > 0) {
      errors.push(...rowErrors)
      return
    }

    valid.push({
      opponent,
      color: color!,
      cadence: rawCadence as ValidatedImportRow['cadence'],
      result: result!,
      reason: reason!,
      moves: movesCheck.ok ? movesCheck.moves : '',
      delta,
      tags: tags ?? '',
      playedAt: playedAt!,
    })
  })

  return { totalRows: rawRecords.length, valid, errors }
}
