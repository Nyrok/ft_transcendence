// Analytics dashboard, multi-format export/import, validation, bulk ops, and SSE stream. Run with `npm test`.
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'

process.env.DB_PATH = ':memory:'
const { app } = await import('../src/app.ts')
const { db } = await import('../src/db/client.ts')
const { aiGames, games } = await import('../src/db/schema.ts')

await app.listen({ port: 0 })
const base = `http://localhost:${(app.server.address() as AddressInfo).port}`

async function api(path: string, body?: object, cookie = '') {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', cookie },
    body: body && JSON.stringify(body),
  })
  const text = await res.text()
  let data: unknown = text
  try {
    data = JSON.parse(text)
  } catch {
    // Non-JSON responses (CSV, XML, PDF) stay raw text.
  }
  return {
    status: res.status,
    headers: res.headers,
    cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '',
    data: data as any,
    text,
  }
}

const signup = async (pseudo: string) =>
  (await api('/api/signup', { pseudo, email: `${pseudo}@test.local`, password: 'echecs123' })).cookie
const [alice, bob] = [await signup('alice'), await signup('bob')]

// Auth guard on all analytics and data routes.
for (const path of ['/api/analytics', '/api/analytics/export?format=csv', '/api/data/games', '/api/data/export?format=json']) {
  assert.equal((await api(path)).status, 401)
}
assert.equal((await api('/api/data/import', { format: 'json', content: '[]' })).status, 401)
assert.equal((await api('/api/data/ai-games', { cadence: 'blitz', color: 'w', moves: 'e4' })).status, 401)
assert.equal((await api('/api/data/bulk/delete', { ids: [1] })).status, 401)
assert.equal((await api('/api/data/bulk/update', { ids: [1], cadence: 'blitz' })).status, 401)

// Seed two ranked games between alice (id 1) and bob (id 2).
await db.insert(games).values([
  {
    whiteId: 1,
    blackId: 2,
    cadence: 'blitz',
    result: 'w',
    reason: 'checkmate',
    moves: 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#',
    whiteDelta: 16,
    blackDelta: -16,
    endedAt: '2026-12-10 14:00:00',
  },
  {
    whiteId: 2,
    blackId: 1,
    cadence: 'rapide',
    result: 'd',
    reason: 'agreement',
    moves: 'd4 d5 c4 e6',
    whiteDelta: 0,
    blackDelta: 0,
    endedAt: '2026-12-14 18:30:00',
  },
])

// Personal analytics with filters.
const initial = await api('/api/analytics', undefined, alice)
assert.equal(initial.status, 200)
assert.equal(initial.data.kpis.totalGames, 2)
assert.equal(initial.data.kpis.wins, 1)
assert.equal(initial.data.kpis.draws, 1)
assert.equal(initial.data.kpis.losses, 0)
assert.equal(initial.data.kpis.winRate, 50)
assert.equal(initial.data.kpis.rankedCount, 2)
assert.equal(initial.data.eloSeries.length, 2)
assert.equal(initial.data.byColor.find((c: { color: string }) => c.color === 'w').wins, 1)

// Date range and cadence filter validation + narrowing.
assert.equal((await api('/api/analytics?from=2026-12-15&to=2026-12-10', undefined, alice)).status, 400)
assert.equal((await api('/api/analytics?from=invalid', undefined, alice)).status, 400)
const blitzOnly = await api('/api/analytics?cadence=blitz&from=2026-12-09&to=2026-12-11', undefined, alice)
assert.equal(blitzOnly.status, 200)
assert.equal(blitzOnly.data.kpis.totalGames, 1)
assert.equal(blitzOnly.data.kpis.wins, 1)

// Platform scope analytics.
const platform = await api('/api/analytics?scope=platform', undefined, bob)
assert.equal(platform.status, 200)
assert.equal(platform.data.scope, 'platform')
assert.equal(platform.data.kpis.totalGames, 2)
assert.equal(platform.data.kpis.activeUsers, 2)

// Dry-run import with one valid row and one invalid row (illegal chess move + bad cadence).
const mixedJson = JSON.stringify([
  {
    opponent: 'kasparov',
    color: 'w',
    cadence: 'bullet',
    result: 'win',
    reason: 'checkmate',
    moves: 'e4 e5 Nf3 Nc6',
    delta: 14,
    date: '2026-12-15 10:00:00',
    tags: 'tournoi, ouverture',
  },
  {
    opponent: 'broken',
    color: 'w',
    cadence: 'hyperbullet',
    result: 'win',
    reason: 'resign',
    moves: 'e4 e9',
    delta: 999,
    date: 'not-a-date',
  },
])

const dryRun = await api('/api/data/import', { format: 'json', content: mixedJson, dryRun: true }, alice)
assert.equal(dryRun.status, 200)
assert.equal(dryRun.data.dryRun, true)
assert.equal(dryRun.data.validCount, 1)
assert.equal(dryRun.data.importedCount, 0)
assert.ok(dryRun.data.errors.length >= 4)

// Atomic import rejects when errors exist and skipInvalid is false.
const atomic = await api('/api/data/import', { format: 'json', content: mixedJson, skipInvalid: false }, alice)
assert.equal(atomic.status, 200)
assert.equal(atomic.data.importedCount, 0)
assert.equal((await api('/api/data/games', undefined, alice)).data.total, 0)

// skipInvalid imports only valid rows.
const partial = await api('/api/data/import', { format: 'json', content: mixedJson, skipInvalid: true }, alice)
assert.equal(partial.status, 200)
assert.equal(partial.data.importedCount, 1)
assert.equal(partial.data.skippedCount, 1)

// Real-time SSE stream receives `ready` and then `update` on CSV import!
const sseController = new AbortController()
const sseRes = await fetch(base + '/api/analytics/stream', {
  headers: { cookie: alice },
  signal: sseController.signal,
})
assert.equal(sseRes.status, 200)
assert.match(sseRes.headers.get('content-type') ?? '', /^text\/event-stream/)
const reader = sseRes.body!.getReader()
const decoder = new TextDecoder()

const firstChunk = await reader.read()
assert.match(decoder.decode(firstChunk.value), /event: ready/)

// CSV import triggers real-time SSE update event.
const csvContent =
  'opponent,color,cadence,result,reason,delta,moves,date,tags\n' +
  'magnus,b,blitz,loss,time,-12,e4 c5 Nf3 d6,2026-12-16 12:00:00,"entrainement, sicilienne"\n' +
  'hikaru,w,rapide,draw,repetition,2,d4 Nf6,2026-12-16 15:00:00,entrainement\n'

const csvImport = await api('/api/data/import', { format: 'csv', content: csvContent }, alice)
assert.equal(csvImport.status, 200)
assert.equal(csvImport.data.importedCount, 2)

const secondChunk = await reader.read()
assert.match(decoder.decode(secondChunk.value), /event: update/)
sseController.abort()

// Export imported games as XML, then re-import XML cleanly into bob's account!
const xmlExport = await api('/api/data/export?format=xml&dataset=imported', undefined, alice)
assert.equal(xmlExport.status, 200)
assert.match(xmlExport.headers.get('content-type') ?? '', /^application\/xml/)
assert.match(xmlExport.text, /<chessData/)
assert.match(xmlExport.text, /<opponent>magnus<\/opponent>/)

const xmlImport = await api('/api/data/import', { format: 'xml', content: xmlExport.text }, bob)
assert.equal(xmlImport.status, 200)
assert.equal(xmlImport.data.importedCount, 3)

// Export CSV, JSON, and full account bundle.
const csvExport = await api('/api/data/export?format=csv&dataset=all', undefined, alice)
assert.equal(csvExport.status, 200)
assert.match(csvExport.headers.get('content-type') ?? '', /^text\/csv/)
assert.match(csvExport.text, /kasparov/)
assert.match(csvExport.text, /magnus/)

const accountExport = await api('/api/data/export?format=json&dataset=account', undefined, alice)
const { outbox } = await import('../src/mail/send.ts')
assert.deepEqual([outbox.at(-1)?.to, outbox.at(-1)?.subject], ['alice@test.local', 'Vos données ont été exportées'])
assert.equal(accountExport.status, 200)
assert.equal(accountExport.data.profile.pseudo, 'alice')
assert.equal(accountExport.data.games.length, 5)

// Analytics report exports: PDF, CSV, JSON, XML.
const pdfRes = await fetch(base + '/api/analytics/export?format=pdf', { headers: { cookie: alice } })
assert.equal(pdfRes.status, 200)
assert.equal(pdfRes.headers.get('content-type'), 'application/pdf')
const pdfBuf = Buffer.from(await pdfRes.arrayBuffer())
assert.equal(pdfBuf.subarray(0, 8).toString('latin1'), '%PDF-1.4')
assert.match(pdfBuf.toString('latin1'), /%%EOF/)

const reportCsv = await api('/api/analytics/export?format=csv&source=imported', undefined, alice)
assert.equal(reportCsv.status, 200)
assert.match(reportCsv.text, /kasparov/)

// Bulk update & bulk delete + cross-user isolation (IDOR guard).
const aliceList = (await api('/api/data/games', undefined, alice)).data
assert.equal(aliceList.total, 3)
const ids = aliceList.items.map((g: { id: number }) => g.id)

// Bob cannot update or delete Alice's imported games.
assert.equal((await api('/api/data/bulk/update', { ids, cadence: 'rapide' }, bob)).data.updatedCount, 0)
assert.equal((await api('/api/data/bulk/delete', { ids }, bob)).data.deletedCount, 0)

// Alice updates cadence and adds a tag on two games.
const bulkUpd = await api('/api/data/bulk/update', { ids: ids.slice(0, 2), cadence: 'rapide', addTag: 'archive-2026' }, alice)
assert.equal(bulkUpd.status, 200)
assert.equal(bulkUpd.data.updatedCount, 2)

const afterUpd = (await api('/api/data/games?tag=archive-2026', undefined, alice)).data
assert.equal(afterUpd.total, 2)
assert.ok(afterUpd.items.every((g: { cadence: string; tags: string }) => g.cadence === 'rapide' && g.tags.includes('archive-2026')))

// Bulk export of selected IDs.
const selectedCsv = await api(`/api/data/export?format=csv&dataset=imported&ids=${ids[0]}`, undefined, alice)
assert.equal(selectedCsv.status, 200)
assert.equal(selectedCsv.text.trim().split('\n').length, 2)

// Bulk delete two games.
const bulkDel = await api('/api/data/bulk/delete', { ids: ids.slice(0, 2) }, alice)
assert.equal(bulkDel.status, 200)
assert.equal(bulkDel.data.deletedCount, 2)
assert.equal((await api('/api/data/games', undefined, alice)).data.total, 1)

// Games against the computer: the server works the result out from the moves.
const eloBefore = (await api('/api/analytics?source=ranked', undefined, alice)).data
const aiGame = (moves: string, extra: object = {}, cookie = alice) => api('/api/data/ai-games', { cadence: 'blitz', color: 'w', moves, ...extra }, cookie)
const outcomeOf = async (moves: string, extra?: object) => {
  const { status, data } = await aiGame(moves, extra)
  assert.equal(status, 200)
  return [data.result, data.reason]
}
assert.deepEqual(await outcomeOf('e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#'), ['win', 'checkmate'])
assert.deepEqual(await outcomeOf('f3 e5 g4 Qh4#'), ['loss', 'checkmate'])
assert.deepEqual(await outcomeOf('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8'), ['draw', 'repetition'])
assert.deepEqual(await outcomeOf('e4 e5', { flagged: 'b' }), ['win', 'time'])
assert.deepEqual(await outcomeOf('e4 e5', { flagged: 'w' }), ['loss', 'time'])
assert.deepEqual(await outcomeOf('e4 e5', { cadence: 'rapide' }), ['loss', 'resign'])
for (const bad of [aiGame(''), aiGame('e4 e9'), aiGame('e4', { cadence: 'hyperbullet' }), aiGame('e4', { color: 'x' }), aiGame('e4', { flagged: 'x' })]) {
  assert.equal((await bad).status, 400)
}

const aiStats = (await api('/api/analytics?source=ai', undefined, alice)).data
assert.equal(aiStats.source, 'ai')
assert.equal(aiStats.kpis.totalGames, 6)
assert.deepEqual([aiStats.kpis.wins, aiStats.kpis.draws, aiStats.kpis.losses], [2, 1, 3])
assert.equal(aiStats.kpis.aiCount, 6)
assert.equal(aiStats.kpis.netDelta, 0)
assert.equal(aiStats.eloSeries.length, 0)
assert.ok(aiStats.recentGames.every((g: { source: string; opponent: string }) => g.source === 'ai' && g.opponent === 'GothamChess'))

// They join the "all" view, leave ranked figures and the platform alone, and stay private to their player.
const everything = (await api('/api/analytics', undefined, alice)).data
assert.equal(everything.kpis.totalGames, 9)
assert.equal(everything.eloSeries.length, 3)
const rankedAfter = (await api('/api/analytics?source=ranked', undefined, alice)).data
assert.deepEqual(rankedAfter.kpis, eloBefore.kpis)
assert.equal((await api('/api/analytics?scope=platform', undefined, alice)).data.kpis.totalGames, 2)
assert.equal((await api('/api/analytics?source=ai', undefined, bob)).data.kpis.totalGames, 0)
assert.equal((await api('/api/data/export?format=json&dataset=ai', undefined, alice)).data.games.length, 6)

// Account deletion also removes imported games and games against the computer.
assert.equal((await aiGame('e4 e5', {}, bob)).status, 200)
const deletedBob = await api('/api/account/delete', { password: 'echecs123' }, bob)
assert.equal(deletedBob.status, 200)
assert.ok((await db.select().from(aiGames)).every((g) => g.userId === 1))

await app.close()
console.log('ok')
