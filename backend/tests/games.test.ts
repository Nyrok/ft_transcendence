// End-to-end check: two accounts, matchmaking, a fool's mate, ELO and stats. Run with `npm test`.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import WebSocket from 'ws'

process.env.DB_PATH = ':memory:'
const { app } = await import('../src/app.ts')
const { eloDelta } = await import('../src/games/elo.ts')

assert.equal(eloDelta(1200, 1200, 'w'), 16)
assert.equal(eloDelta(1200, 1200, 'd'), 0)
assert.equal(eloDelta(1600, 1200, 'w'), 3)

await app.listen({ port: 0 })
const base = `localhost:${(app.server.address() as AddressInfo).port}`

async function api(path: string, body?: object, cookie = '') {
  const res = await fetch(`http://${base}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', cookie },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '', data: await res.json() }
}

assert.equal((await api('/api/signup', { pseudo: 'x', email: 'bad', password: '1' })).status, 400)
const a = await api('/api/signup', { pseudo: 'alice', email: 'a@test.local', password: 'echecs123' })
const b = await api('/api/signup', { pseudo: 'bob', email: 'b@test.local', password: 'echecs123' })
assert.equal(a.status, 200)
assert.equal((await api('/api/signup', { pseudo: 'ALICE', email: 'c@test.local', password: 'echecs123' })).status, 409)
assert.equal((await api('/api/login', { pseudo: 'alice', password: 'wrong1234' })).status, 401)
assert.equal((await api('/api/login', { pseudo: 'alice', password: 'echecs123' })).status, 200)
assert.equal((await api('/api/me')).data, null)

function client(cookie: string) {
  const ws = new WebSocket(`ws://${base}/ws`, { headers: { cookie } })
  const inbox: any[] = []
  const waiters: [string, (m: any) => void][] = []
  ws.on('message', (d) => {
    const m = JSON.parse(String(d))
    const i = waiters.findIndex(([t]) => t === m.t)
    if (i >= 0) waiters.splice(i, 1)[0][1](m)
    else inbox.push(m)
  })
  return {
    ws,
    send: (m: object) => ws.send(JSON.stringify(m)),
    next: (t: string) =>
      new Promise<any>((ok) => {
        const i = inbox.findIndex((m) => m.t === t)
        if (i >= 0) ok(inbox.splice(i, 1)[0])
        else waiters.push([t, ok])
      }),
  }
}

const ca = client(a.cookie)
const cb = client(b.cookie)
await Promise.all([once(ca.ws, 'open'), once(cb.ws, 'open')])
ca.send({ t: 'ping' })
await ca.next('pong')
ca.send({ t: 'seek', cadence: 'blitz' })
await ca.next('waiting')
cb.send({ t: 'seek', cadence: 'blitz' })
const [ga, gb] = await Promise.all([ca.next('game'), cb.next('game')])
assert.notEqual(ga.color, gb.color)
const white = ga.color === 'w' ? ca : cb
const black = ga.color === 'w' ? cb : ca

// A third player watches the game: same moves, no colour, and no way to play.
const carol = await api('/api/signup', { pseudo: 'carol', email: 'carol@test.local', password: 'echecs123' })
const cc = client(carol.cookie)
await once(cc.ws, 'open')
const [live] = (await api('/api/games/live', undefined, carol.cookie)).data
assert.deepEqual([live.white.pseudo, live.black.pseudo, live.moves, live.watchers].sort(), [0, 0, 'alice', 'bob'].sort())
cc.send({ t: 'watch', game: 999 })
assert.equal((await cc.next('error')).message, 'Partie indisponible')
cc.send({ t: 'watch', game: live.id })
assert.equal((await cc.next('game')).color, null)
cc.send({ t: 'move', from: 'f2', to: 'f3' })
assert.equal((await api('/api/games/live', undefined, carol.cookie)).data[0].watchers, 1)

black.send({ t: 'move', from: 'e7', to: 'e5' }) // not black's turn: ignored
for (const [p, from, to] of [[white, 'f2', 'f3'], [black, 'e7', 'e5'], [white, 'g2', 'g4'], [black, 'd8', 'h4']] as const) {
  p.send({ t: 'move', from, to })
  await Promise.all([ca.next('move'), cb.next('move')])
}
const [endW, endB] = await Promise.all([white.next('end'), black.next('end')])
assert.deepEqual(await cc.next('end'), { t: 'end', winner: 'b', reason: 'checkmate' })
for (let i = 0; i < 4; i++) await cc.next('move')
assert.deepEqual((await api('/api/games/live', undefined, carol.cookie)).data, [])
assert.deepEqual([endW.result, endW.reason, endW.delta, endW.elo], ['loss', 'checkmate', -16, 1184])
assert.deepEqual([endB.result, endB.delta, endB.elo], ['win', 16, 1216])

const winner = ga.color === 'b' ? a : b
const me = (await api('/api/me', undefined, winner.cookie)).data
assert.deepEqual(me.stats, { games: 1, draws: 0, wins: 1, losses: 0, best: 1216 })
assert.equal(me.history[0].result, 'win')
const unlocked = me.achievements.filter((a: { unlocked: boolean }) => a.unlocked).map((a: { id: string }) => a.id)
assert.deepEqual(unlocked, ['first-game', 'first-win', 'mate', 'quick-mate'])
assert.deepEqual(me.achievements.find((a: { id: string }) => a.id === 'elo').current, 1216)
assert.deepEqual(me.progression, { level: 1, xp: 30, from: 0, to: 100 })
assert.equal((await api('/api/leaderboard', undefined, a.cookie)).data[0].elo, 1216)

ca.ws.close()
cb.ws.close()
cc.ws.close()
await app.close()
console.log('ok')
