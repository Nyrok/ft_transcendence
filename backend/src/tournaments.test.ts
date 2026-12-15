// A 4-player tournament from registration to the final, over real WebSocket games. Run with `npm test`.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import WebSocket from 'ws'

process.env.DB_PATH = ':memory:'
const { server } = await import('./server.ts')

server.listen(0)
await once(server, 'listening')
const base = `localhost:${(server.address() as AddressInfo).port}`

async function api(path: string, body?: object, cookie = '') {
  const res = await fetch(`http://${base}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', cookie },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '', data: await res.json() }
}

const names = ['alice', 'bob', 'carol', 'dave', 'erin']
const cookies: Record<string, string> = {}
for (const n of names) cookies[n] = (await api('/api/signup', { pseudo: n, email: `${n}@test.local`, password: 'echecs123' })).cookie

// Login works with the email as well as the pseudo.
assert.equal((await api('/api/login', { pseudo: 'alice@test.local', password: 'echecs123' })).status, 200)
assert.equal((await api('/api/login', { pseudo: 'alice@test.local', password: 'wrong1234' })).status, 401)

assert.equal((await api('/api/tournaments')).status, 401)
assert.equal((await api('/api/tournaments', { name: 'x', cadence: 'blitz', size: 4 }, cookies.alice)).status, 400)
assert.equal((await api('/api/tournaments', { name: 'Coupe', cadence: 'blitz', size: 5 }, cookies.alice)).status, 400)
const created = await api('/api/tournaments', { name: 'Coupe du jeudi', cadence: 'blitz', size: 4 }, cookies.alice)
assert.equal(created.status, 200)
const id = created.data.id
assert.deepEqual([created.data.status, created.data.players.length, created.data.joined, created.data.matches.length], ['open', 1, true, 0])

// Join twice counts once; leaving frees the seat.
await api('/api/tournaments/join', { id }, cookies.bob)
assert.equal((await api('/api/tournaments/join', { id }, cookies.bob)).data.players.length, 2)
assert.equal((await api('/api/tournaments/leave', { id }, cookies.bob)).data.players.length, 1)
assert.equal((await api('/api/tournaments/join', { id: 999 }, cookies.bob)).status, 404)
for (const n of ['bob', 'carol']) await api('/api/tournaments/join', { id }, cookies[n])
const full = await api('/api/tournaments/join', { id }, cookies.dave)

// Full: it starts, with two semi-finals and an empty final.
assert.equal(full.data.status, 'running')
assert.deepEqual(full.data.matches.map((m: any) => [m.round, m.slot, !!m.a && !!m.b]), [[1, 0, true], [1, 1, true], [2, 0, false]])
assert.equal((await api('/api/tournaments/join', { id }, cookies.erin)).status, 409)
assert.equal((await api('/api/tournaments/leave', { id }, cookies.alice)).status, 409)
assert.equal((await api('/api/tournaments', undefined, cookies.erin)).data[0].joined, false)

function client(name: string) {
  const ws = new WebSocket(`ws://${base}/ws`, { headers: { cookie: cookies[name] } })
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
const clients: Record<string, ReturnType<typeof client>> = {}
for (const n of names) {
  clients[n] = client(n)
  await once(clients[n].ws, 'open')
}

/** Plays a match: both players ask for it, then `loser` resigns (or they agree a draw). */
async function playMatch(match: { id: number; a: string; b: string }, outcome: 'a' | 'draw') {
  const [a, b] = [clients[match.a], clients[match.b]]
  a.send({ t: 'seek', match: match.id })
  await a.next('waiting')
  b.send({ t: 'seek', match: match.id })
  const [ga, gb] = await Promise.all([a.next('game'), b.next('game')])
  assert.notEqual(ga.color, gb.color)
  assert.equal(ga.cadence, 'blitz')
  if (outcome === 'draw') {
    a.send({ t: 'draw' })
    await b.next('draw')
    b.send({ t: 'draw' })
  } else b.send({ t: 'resign' })
  const [ea] = await Promise.all([a.next('end'), b.next('end')])
  assert.equal(ea.result, outcome === 'draw' ? 'draw' : 'win')
}

// An outsider cannot start someone else's match, and nobody can play the final yet.
const [semi1, semi2, final] = full.data.matches
clients.erin.send({ t: 'seek', match: semi1.id })
assert.equal((await clients.erin.next('error')).message, 'Match indisponible')
clients[semi1.a].send({ t: 'seek', match: final.id })
await clients[semi1.a].next('error')

// A draw decides nothing; the replay does.
await playMatch(semi1, 'draw')
let now = (await api(`/api/tournaments/detail?id=${id}`, undefined, cookies[semi1.a])).data
assert.equal(now.matches[0].winner, null)
assert.equal(now.matches[0].mine, true)
await playMatch(semi1, 'a')
await playMatch(semi2, 'a')
now = (await api(`/api/tournaments/detail?id=${id}`, undefined, cookies[semi1.a])).data
assert.deepEqual([now.matches[0].winner, now.matches[1].winner], [semi1.a, semi2.a])
assert.deepEqual([now.matches[2].a, now.matches[2].b, now.matches[2].mine], [semi1.a, semi2.a, true])
assert.equal(now.status, 'running')

// A finished match cannot be replayed.
clients[semi1.b].send({ t: 'seek', match: semi1.id })
await clients[semi1.b].next('error')

await playMatch(now.matches[2], 'a')
now = (await api(`/api/tournaments/detail?id=${id}`, undefined, cookies.erin)).data
assert.deepEqual([now.status, now.winner, now.matches[2].winner], ['done', semi1.a, semi1.a])
assert.equal((await api('/api/tournaments', undefined, cookies.erin)).data[0].winner, semi1.a)

// An emptied tournament disappears.
const solo = (await api('/api/tournaments', { name: 'Solo', cadence: 'rapide', size: 8 }, cookies.erin)).data
assert.equal((await api('/api/tournaments/leave', { id: solo.id }, cookies.erin)).data, null)
assert.equal((await api(`/api/tournaments/detail?id=${solo.id}`, undefined, cookies.erin)).status, 404)

for (const n of names) clients[n].ws.close()
server.close()
console.log('ok')
