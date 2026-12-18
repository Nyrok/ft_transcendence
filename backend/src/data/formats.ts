import type { ExportFormat, UnifiedGame } from './types.ts'

const CSV_COLUMNS = ['id', 'source', 'date', 'opponent', 'color', 'cadence', 'result', 'reason', 'delta', 'moves', 'tags'] as const

// Prefix formula-starting cells with a single quote to protect spreadsheet imports.
function csvCell(value: string | number | null | undefined) {
  const raw = value === null || value === undefined ? '' : String(value)
  const safe = /^[=+\-@\t\r]/.test(raw) && typeof value === 'string' ? `'${raw}` : raw
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function gamesToCsv(games: UnifiedGame[]) {
  const header = CSV_COLUMNS.join(',')
  const lines = games.map((g) =>
    [g.id, g.source, g.date, g.opponent, g.color, g.cadence, g.result, g.reason, g.delta, g.moves, g.tags].map(csvCell).join(','),
  )
  return [header, ...lines].join('\r\n') + '\r\n'
}

function escapeXml(value: string | number | null | undefined) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function unescapeXml(value: string) {
  return value
    .replaceAll('&apos;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&amp;', '&')
}

export function gamesToXml(games: UnifiedGame[], meta: { user: string; dataset: string; exportedAt: string }) {
  const rows = games
    .map(
      (g) =>
        `    <game id="${escapeXml(g.id)}" source="${escapeXml(g.source)}">\n` +
        `      <date>${escapeXml(g.date)}</date>\n` +
        `      <opponent>${escapeXml(g.opponent)}</opponent>\n` +
        `      <color>${escapeXml(g.color)}</color>\n` +
        `      <cadence>${escapeXml(g.cadence)}</cadence>\n` +
        `      <result>${escapeXml(g.result)}</result>\n` +
        `      <reason>${escapeXml(g.reason)}</reason>\n` +
        `      <delta>${escapeXml(g.delta)}</delta>\n` +
        `      <moves>${escapeXml(g.moves)}</moves>\n` +
        `      <tags>${escapeXml(g.tags)}</tags>\n` +
        `    </game>`,
    )
    .join('\n')
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<chessData user="${escapeXml(meta.user)}" dataset="${escapeXml(meta.dataset)}" exportedAt="${escapeXml(meta.exportedAt)}" count="${games.length}">\n` +
    `  <games>\n${rows}${rows ? '\n' : ''}  </games>\n` +
    `</chessData>\n`
  )
}

export type AccountBundle = {
  exportedAt: string
  profile: { pseudo: string; email: string; elo: number; bestElo: number; createdAt: string }
  stats: { games: number; wins: number; draws: number; losses: number }
  friends: string[]
  tournaments: { id: number; name: string; cadence: string; size: number; status: string; createdAt: string }[]
  games: UnifiedGame[]
}

export function accountBundleToXml(bundle: AccountBundle) {
  const friends = bundle.friends.map((f) => `    <friend>${escapeXml(f)}</friend>`).join('\n')
  const tournaments = bundle.tournaments
    .map(
      (t) =>
        `    <tournament id="${escapeXml(t.id)}" status="${escapeXml(t.status)}" cadence="${escapeXml(t.cadence)}" size="${escapeXml(t.size)}">` +
        `<name>${escapeXml(t.name)}</name><createdAt>${escapeXml(t.createdAt)}</createdAt></tournament>`,
    )
    .join('\n')
  const gamesXml = bundle.games
    .map(
      (g) =>
        `    <game id="${escapeXml(g.id)}" source="${escapeXml(g.source)}">` +
        `<date>${escapeXml(g.date)}</date><opponent>${escapeXml(g.opponent)}</opponent>` +
        `<color>${escapeXml(g.color)}</color><cadence>${escapeXml(g.cadence)}</cadence>` +
        `<result>${escapeXml(g.result)}</result><reason>${escapeXml(g.reason)}</reason>` +
        `<delta>${escapeXml(g.delta)}</delta><moves>${escapeXml(g.moves)}</moves><tags>${escapeXml(g.tags)}</tags></game>`,
    )
    .join('\n')
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<accountExport exportedAt="${escapeXml(bundle.exportedAt)}">\n` +
    `  <profile>\n` +
    `    <pseudo>${escapeXml(bundle.profile.pseudo)}</pseudo>\n` +
    `    <email>${escapeXml(bundle.profile.email)}</email>\n` +
    `    <elo>${bundle.profile.elo}</elo>\n` +
    `    <bestElo>${bundle.profile.bestElo}</bestElo>\n` +
    `    <createdAt>${escapeXml(bundle.profile.createdAt)}</createdAt>\n` +
    `  </profile>\n` +
    `  <stats games="${bundle.stats.games}" wins="${bundle.stats.wins}" draws="${bundle.stats.draws}" losses="${bundle.stats.losses}" />\n` +
    `  <friends>\n${friends}${friends ? '\n' : ''}  </friends>\n` +
    `  <tournaments>\n${tournaments}${tournaments ? '\n' : ''}  </tournaments>\n` +
    `  <games>\n${gamesXml}${gamesXml ? '\n' : ''}  </games>\n` +
    `</accountExport>\n`
  )
}

export function serializeGames(games: UnifiedGame[], format: ExportFormat, meta: { user: string; dataset: string; exportedAt: string }) {
  if (format === 'csv') return { mime: 'text/csv; charset=utf-8', ext: 'csv', body: gamesToCsv(games) }
  if (format === 'xml') return { mime: 'application/xml; charset=utf-8', ext: 'xml', body: gamesToXml(games, meta) }
  return {
    mime: 'application/json; charset=utf-8',
    ext: 'json',
    body: JSON.stringify({ ...meta, count: games.length, games }, null, 2) + '\n',
  }
}

// RFC 4180 CSV parser returning an array of header-keyed string records.
export function parseCsvRecords(input: string): Record<string, string>[] {
  const text = input.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
      continue
    }
    if (ch === '"') {
      if (field.length > 0) throw new Error('Guillemet inattendu dans le CSV')
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++
      row.push(field)
      if (row.some((cell) => cell.trim() !== '')) rows.push(row)
      row = []
      field = ''
    } else if (ch === '\n') {
      row.push(field)
      if (row.some((cell) => cell.trim() !== '')) rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  if (inQuotes) throw new Error('Guillemet non fermé dans le CSV')
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    if (row.some((cell) => cell.trim() !== '')) rows.push(row)
  }
  if (rows.length < 2) return []

  const headers = rows[0].map((h) => h.trim().toLowerCase())
  return rows.slice(1).map((cells) => {
    const record: Record<string, string> = {}
    headers.forEach((header, idx) => {
      if (header) record[header] = cells[idx] ?? ''
    })
    return record
  })
}

const XML_FIELDS = ['date', 'playedat', 'opponent', 'color', 'cadence', 'result', 'reason', 'delta', 'moves', 'tags'] as const

// Extracts <game>...</game> records from XML export documents.
export function parseXmlRecords(input: string): Record<string, string>[] {
  const cleaned = input.replace(/^\uFEFF/, '').trim()
  if (!cleaned.startsWith('<')) throw new Error('Document XML invalide')
  const matches = [...cleaned.matchAll(/<game\b[^>]*>([\s\S]*?)<\/game>/gi)]
  if (matches.length === 0 && !/<games\b[^>]*\/>/i.test(cleaned) && !/<games\b[^>]*>\s*<\/games>/i.test(cleaned)) {
    throw new Error('Aucune balise <game> trouvée dans le XML')
  }
  return matches.map((match) => {
    const body = match[1]
    const record: Record<string, string> = {}
    for (const field of XML_FIELDS) {
      const tagMatch = body.match(new RegExp(`<${field}>([\\s\\S]*?)<\\/${field}>`, 'i'))
      if (tagMatch) record[field] = unescapeXml(tagMatch[1].trim())
    }
    return record
  })
}
