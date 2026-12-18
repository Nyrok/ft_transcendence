import type { AnalyticsReport } from './types.ts'

const PAGE_W = 595
const PAGE_H = 842
const MARGIN = 44

const CADENCE_LABELS: Record<string, string> = { bullet: 'Bullet', blitz: 'Blitz', rapide: 'Rapide' }
const RESULT_LABELS: Record<string, string> = { win: 'Victoire', loss: 'Defaite', draw: 'Nulle' }
const SOURCE_LABELS: Record<string, string> = { all: 'Toutes', ranked: 'Classees', ai: 'IA', imported: 'Importees' }
const REASON_LABELS: Record<string, string> = {
  checkmate: 'Echec et mat',
  stalemate: 'Pat',
  repetition: 'Triple repetition',
  material: 'Materiel insuffisant',
  fifty: 'Regle des 50 coups',
  resign: 'Abandon',
  agreement: 'Nulle acceptee',
  time: 'Temps ecoule',
}

// Encode UTF-8 string into PDF literal bytes using WinAnsiEncoding (CP1252).
function encodePdfText(input: string) {
  let out = ''
  for (const ch of input) {
    const code = ch.codePointAt(0) ?? 32
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += '\\' + ch
    } else if (code >= 0x20 && code <= 0x7e) {
      out += ch
    } else if (code >= 0xa0 && code <= 0xff) {
      out += '\\' + code.toString(8).padStart(3, '0')
    } else if (code === 0x2019 || code === 0x2018) {
      out += "'"
    } else if (code === 0x2013 || code === 0x2014) {
      out += '-'
    } else if (code === 0x20ac) {
      out += '\\200'
    } else if (code === 0x0153) {
      out += '\\234'
    } else if (code === 0x0152) {
      out += '\\214'
    } else {
      out += ' '
    }
  }
  return `(${out})`
}

function clip(value: string, max: number) {
  return value.length > max ? value.slice(0, max - 1) + '.' : value
}

class PdfCanvas {
  private pages: string[][] = [[]]
  private y = PAGE_H - MARGIN

  private current() {
    return this.pages[this.pages.length - 1]
  }

  private ensureSpace(needed: number) {
    if (this.y - needed < MARGIN) {
      this.pages.push([])
      this.y = PAGE_H - MARGIN
    }
  }

  heading(text: string) {
    this.ensureSpace(28)
    this.current().push(`BT /F2 17 Tf ${MARGIN} ${this.y} Td ${encodePdfText(text)} Tj ET`)
    this.y -= 22
  }

  subheading(text: string) {
    this.ensureSpace(24)
    this.y -= 6
    this.current().push(`0.88 0.88 0.88 RG 0.6 w ${MARGIN} ${this.y + 12} m ${PAGE_W - MARGIN} ${this.y + 12} l S`)
    this.current().push(`BT /F2 11 Tf ${MARGIN} ${this.y - 2} Td ${encodePdfText(text)} Tj ET`)
    this.y -= 18
  }

  line(text: string, size = 9.5, bold = false) {
    this.ensureSpace(15)
    const font = bold ? '/F2' : '/F1'
    this.current().push(`BT ${font} ${size} Tf ${MARGIN} ${this.y} Td ${encodePdfText(text)} Tj ET`)
    this.y -= size + 5
  }

  row(columns: [text: string, x: number][], size = 8.5, bold = false) {
    this.ensureSpace(14)
    const font = bold ? '/F2' : '/F1'
    for (const [text, x] of columns) {
      this.current().push(`BT ${font} ${size} Tf ${x} ${this.y} Td ${encodePdfText(text)} Tj ET`)
    }
    this.y -= size + 4.5
  }

  gap(px = 8) {
    this.y -= px
  }

  build(): Buffer {
    const objects: string[] = []
    const add = (body: string) => {
      objects.push(body)
      return objects.length
    }

    const catalogId = add('')
    const pagesId = add('')
    const fontRegularId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
    const fontBoldId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')

    const pageIds: number[] = []
    this.pages.forEach((commands, idx) => {
      const footer = `BT /F1 8 Tf ${MARGIN} 24 Td ${encodePdfText(`ft_transcendence - Rapport analytique - Page ${idx + 1}/${this.pages.length}`)} Tj ET`
      const stream = [...commands, footer].join('\n')
      const contentId = add(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`)
      const pageId = add(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
          `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      )
      pageIds.push(pageId)
    })

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`

    let pdf = '%PDF-1.4\n'
    const offsets: number[] = [0]
    objects.forEach((obj, i) => {
      offsets.push(Buffer.byteLength(pdf, 'latin1'))
      pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`
    })

    const xrefOffset = Buffer.byteLength(pdf, 'latin1')
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
    for (let i = 1; i < offsets.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    return Buffer.from(pdf, 'latin1')
  }
}

export function buildAnalyticsPdf(report: AnalyticsReport, pseudo: string): Buffer {
  const doc = new PdfCanvas()
  const scopeLabel = report.scope === 'platform' ? 'Plateforme (global)' : `Joueur : ${pseudo}`
  const periodLabel =
    report.filters.from || report.filters.to
      ? `Periode : ${report.filters.from ?? '...'} au ${report.filters.to ?? '...'}`
      : 'Periode : Toutes les dates'
  const filterParts = [
    `Source : ${SOURCE_LABELS[report.source] ?? report.source}`,
    report.filters.cadence ? `Cadence : ${CADENCE_LABELS[report.filters.cadence] ?? report.filters.cadence}` : null,
    report.filters.result ? `Resultat : ${RESULT_LABELS[report.filters.result] ?? report.filters.result}` : null,
    report.filters.color ? `Couleur : ${report.filters.color === 'w' ? 'Blancs' : 'Noirs'}` : null,
    report.filters.opponent ? `Adversaire : ${report.filters.opponent}` : null,
  ].filter(Boolean)

  doc.heading('Rapport Analytique - Echecs')
  doc.line(`${scopeLabel}  |  Genere le ${report.live.updatedAt.slice(0, 19).replace('T', ' ')} UTC`, 9)
  doc.line(`${periodLabel}  |  ${filterParts.join('  |  ')}`, 8.5)
  doc.gap(4)

  doc.subheading('Indicateurs cles')
  const { kpis } = report
  doc.row(
    [
      [`Parties : ${kpis.totalGames}`, MARGIN],
      [`Victoires : ${kpis.wins}`, 175],
      [`Nulles : ${kpis.draws}`, 305],
      [`Defaites : ${kpis.losses}`, 435],
    ],
    9.5,
    true,
  )
  doc.row(
    [
      [`Taux victoire : ${kpis.winRate} %`, MARGIN],
      [`ELO actuel : ${kpis.currentElo}`, 175],
      [`Meilleur ELO : ${kpis.bestElo}`, 305],
      [`Coups moy. : ${kpis.avgMoves}`, 435],
    ],
    9,
  )
  doc.row(
    [
      [`Bilan ELO : ${kpis.netDelta >= 0 ? `+${kpis.netDelta}` : kpis.netDelta}`, MARGIN],
      [`Meilleure serie : ${kpis.bestWinStreak} V`, 175],
      [`Classees : ${kpis.rankedCount}`, 305],
      [`Importees : ${kpis.importedCount}`, 435],
    ],
    9,
  )
  if (report.scope === 'personal') doc.line(`Contre l'IA : ${kpis.aiCount}`, 9)

  doc.subheading('Performance par cadence')
  doc.row(
    [
      ['Cadence', MARGIN],
      ['Parties', 140],
      ['V / N / D', 220],
      ['Taux V.', 340],
      ['Coups moy.', 420],
      ['Delta ELO', 500],
    ],
    8.5,
    true,
  )
  for (const row of report.byCadence) {
    doc.row([
      [CADENCE_LABELS[row.cadence] ?? row.cadence, MARGIN],
      [String(row.games), 140],
      [`${row.wins} / ${row.draws} / ${row.losses}`, 220],
      [`${row.winRate} %`, 340],
      [String(row.avgMoves), 420],
      [row.netDelta >= 0 ? `+${row.netDelta}` : String(row.netDelta), 500],
    ])
  }

  if (report.byReason.length > 0) {
    doc.subheading('Motifs de fin de partie')
    doc.row(
      [
        ['Motif', MARGIN],
        ['Parties', 260],
        ['Part', 360],
      ],
      8.5,
      true,
    )
    for (const item of report.byReason) {
      doc.row([
        [REASON_LABELS[item.reason] ?? item.reason, MARGIN],
        [String(item.count), 260],
        [`${item.share} %`, 360],
      ])
    }
  }

  doc.subheading(`Parties filtrees (${report.recentGames.length})`)
  if (report.recentGames.length === 0) {
    doc.line('Aucune partie ne correspond aux filtres actifs.', 9)
  } else {
    doc.row(
      [
        ['Date', MARGIN],
        ['Adversaire', 122],
        ['Cadence', 238],
        ['Resultat', 302],
        ['Motif', 368],
        ['Coups', 462],
        ['Delta', 512],
      ],
      8,
      true,
    )
    for (const game of report.recentGames.slice(0, 60)) {
      doc.row(
        [
          [game.date.slice(0, 10), MARGIN],
          [clip(game.opponent, 20), 122],
          [CADENCE_LABELS[game.cadence] ?? game.cadence, 238],
          [RESULT_LABELS[game.result] ?? game.result, 302],
          [clip(REASON_LABELS[game.reason] ?? game.reason, 16), 368],
          [String(game.movesCount), 462],
          [game.delta >= 0 ? `+${game.delta}` : String(game.delta), 512],
        ],
        8,
      )
    }
  }

  return doc.build()
}
