import type { FastifyPluginAsync } from 'fastify'
import { badRequest } from '../http/errors.ts'
import { requireUser } from '../http/requireUser.ts'
import { confirmDataExport } from '../mail/confirmations.ts'
import { emailOf } from '../users/players.ts'
import { recordAiGame, type AiGameBody } from './aiGames.ts'
import { buildAnalyticsReport, parseAnalyticsFilters } from './analytics.ts'
import { liveMetrics, subscribeAnalytics } from './events.ts'
import { serializeGames } from './formats.ts'
import { bulkDeleteImportedGames, bulkUpdateImportedGames, exportUserData, importUserGames, listImportedGames } from './operations.ts'
import { buildAnalyticsPdf } from './pdf.ts'
import { DATASETS, REPORT_FORMATS, type DatasetKind, type ExportFormat, type ReportFormat } from './types.ts'
import { isExportFormat, MAX_IMPORT_BYTES } from './validate.ts'

const isReportFormat = (value: unknown): value is ReportFormat => typeof value === 'string' && (REPORT_FORMATS as readonly string[]).includes(value)
const isDataset = (value: unknown): value is DatasetKind => typeof value === 'string' && (DATASETS as readonly string[]).includes(value)

type ImportBody = {
  format: string
  content: string
  dryRun?: boolean
  skipInvalid?: boolean
}

export const dataRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', requireUser)

  const openStreams = new Set<() => void>()
  app.addHook('onClose', async () => {
    for (const close of openStreams) close()
    openStreams.clear()
  })

  app.get<{ Querystring: Record<string, string | undefined> }>('/api/analytics', async (req) => {
    const filters = parseAnalyticsFilters(req.query)
    return buildAnalyticsReport(req.user.id, filters)
  })

  app.get('/api/analytics/stream', async (req, reply) => {
    reply.hijack()
    const raw = reply.raw
    raw.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })

    const sendEvent = (event: string, data: unknown) => {
      if (!raw.writableEnded) raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    }

    sendEvent('ready', liveMetrics())

    const unsubscribe = subscribeAnalytics((event) => {
      if (!event.userIds || event.userIds.includes(req.user.id) || event.kind === 'game_finished') {
        sendEvent('update', { kind: event.kind, ...liveMetrics() })
      }
    })

    const heartbeat = setInterval(() => {
      if (!raw.writableEnded) raw.write(': ping\n\n')
    }, 20_000)

    const cleanup = () => {
      clearInterval(heartbeat)
      unsubscribe()
      openStreams.delete(cleanup)
      if (!raw.writableEnded) raw.end()
    }

    openStreams.add(cleanup)
    req.raw.on('close', cleanup)
  })

  app.get<{ Querystring: Record<string, string | undefined> }>('/api/analytics/export', async (req, reply) => {
    const format = req.query.format ?? 'csv'
    if (!isReportFormat(format)) throw badRequest('Format invalide (pdf, csv, json ou xml)')
    const filters = parseAnalyticsFilters(req.query)
    const report = await buildAnalyticsReport(req.user.id, filters)
    const stamp = report.live.updatedAt.slice(0, 10)

    if (format === 'pdf') {
      const pdf = buildAnalyticsPdf(report, req.user.pseudo)
      return reply
        .headers({
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="rapport-analytique-${stamp}.pdf"`,
          'X-Content-Type-Options': 'nosniff',
        })
        .send(pdf)
    }

    if (format === 'json') {
      return reply
        .headers({
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="rapport-analytique-${stamp}.json"`,
        })
        .send(JSON.stringify(report, null, 2) + '\n')
    }

    const serialized = serializeGames(report.recentGames, format, {
      user: req.user.pseudo,
      dataset: `${report.scope}-${report.source}`,
      exportedAt: report.live.updatedAt,
    })
    return reply
      .headers({
        'Content-Type': serialized.mime,
        'Content-Disposition': `attachment; filename="rapport-analytique-${stamp}.${serialized.ext}"`,
      })
      .send(serialized.body)
  })

  app.post<{ Body: AiGameBody }>(
    '/api/data/ai-games',
    {
      schema: {
        body: {
          type: 'object',
          required: ['cadence', 'color', 'moves'],
          properties: {
            cadence: { type: 'string' },
            color: { type: 'string', enum: ['w', 'b'] },
            moves: { type: 'string' },
            flagged: { type: 'string', enum: ['w', 'b'] },
          },
        },
      },
    },
    async (req) => recordAiGame(req.user.id, req.body),
  )

  app.get<{ Querystring: { cadence?: string; result?: string; search?: string; tag?: string; page?: string; pageSize?: string } }>(
    '/api/data/games',
    async (req) =>
      listImportedGames(req.user.id, {
        cadence: req.query.cadence,
        result: req.query.result,
        search: req.query.search,
        tag: req.query.tag,
        page: req.query.page ? Number(req.query.page) : undefined,
        pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
      }),
  )

  app.get<{ Querystring: { format?: string; dataset?: string; ids?: string } }>('/api/data/export', async (req, reply) => {
    const format = req.query.format ?? 'json'
    const dataset = req.query.dataset ?? 'all'
    if (!isExportFormat(format)) throw badRequest('Format invalide (json, csv ou xml)')
    if (!isDataset(dataset)) throw badRequest('Jeu de données invalide (all, ranked, ai, imported ou account)')

    let ids: number[] | undefined
    if (req.query.ids?.trim()) {
      ids = req.query.ids
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isInteger(n) && n > 0)
      if (ids.length === 0) throw badRequest('Identifiants invalides')
    }

    const exported = await exportUserData(req.user.id, req.user.pseudo, { format, dataset, ids })
    if (dataset === 'account') await confirmDataExport(await emailOf(req.user.id), req.user.pseudo, format)
    return reply
      .headers({
        'Content-Type': exported.mime,
        'Content-Disposition': `attachment; filename="${exported.filename}"`,
        'X-Content-Type-Options': 'nosniff',
      })
      .send(exported.body)
  })

  app.post<{ Body: ImportBody }>(
    '/api/data/import',
    {
      bodyLimit: MAX_IMPORT_BYTES,
      schema: {
        body: {
          type: 'object',
          required: ['format', 'content'],
          properties: {
            format: { type: 'string' },
            content: { type: 'string' },
            dryRun: { type: 'boolean' },
            skipInvalid: { type: 'boolean' },
          },
        },
      },
    },
    async (req) => {
      if (!isExportFormat(req.body.format)) throw badRequest('Format invalide (json, csv ou xml)')
      return importUserGames(req.user.id, {
        format: req.body.format as ExportFormat,
        content: req.body.content,
        dryRun: req.body.dryRun,
        skipInvalid: req.body.skipInvalid,
      })
    },
  )

  app.post<{ Body: { ids: number[]; cadence?: string; tags?: string; addTag?: string; removeTag?: string } }>(
    '/api/data/bulk/update',
    {
      schema: {
        body: {
          type: 'object',
          required: ['ids'],
          properties: {
            ids: { type: 'array', items: { type: 'integer' } },
            cadence: { type: 'string' },
            tags: { type: 'string' },
            addTag: { type: 'string' },
            removeTag: { type: 'string' },
          },
        },
      },
    },
    async (req) => bulkUpdateImportedGames(req.user.id, req.body),
  )

  app.post<{ Body: { ids: number[] } }>(
    '/api/data/bulk/delete',
    {
      schema: {
        body: {
          type: 'object',
          required: ['ids'],
          properties: {
            ids: { type: 'array', items: { type: 'integer' } },
          },
        },
      },
    },
    async (req) => bulkDeleteImportedGames(req.user.id, req.body.ids),
  )
}
