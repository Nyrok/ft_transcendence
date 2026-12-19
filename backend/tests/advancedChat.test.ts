import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import WebSocket from 'ws'

process.env.DB_PATH = ':memory:'
const { app } = await import('../src/app.ts')

await app.listen({ port: 0 })
const host = `localhost:${(app.server.address() as AddressInfo).port}`

async function api(path: string, body?: object, cookie = '') {
  const res = await fetch(`http://${host}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', cookie },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '', data: await res.json() }
}

const signup = async (pseudo: string) => (await api('/api/signup', { pseudo, email: `${pseudo}@test.local`, password: 'echecs123' })).cookie
const [alice, bob, carol] = [await signup('alice'), await signup('bob'), await signup('carol')]

// The live stream of a player's chat, as the events it has received so far.
async function stream(cookie: string) {
  const controller = new AbortController()
  const res = await fetch(`http://${host}/api/chat-events`, { headers: { cookie }, signal: controller.signal })
  const events: { kind: string; from: string }[] = []
  const reader = res.body!.getReader()
  void (async () => {
    const decoder = new TextDecoder()
    try {
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        for (const line of decoder.decode(value).split('\n')) if (line.startsWith('data: ')) events.push(JSON.parse(line.slice(6)))
      }
    } catch {}
  })()
  return { events, close: () => controller.abort() }
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 60))

assert.equal((await fetch(`http://${host}/api/chat-events`)).status, 401)
const bobStream = await stream(bob)
const aliceStream = await stream(alice)

// Typing, a message, then the read receipt.
await api('/api/chat/bob/typing', {}, alice)
await api('/api/chat/bob', { text: 'salut' }, alice)
await settle()
assert.deepEqual(bobStream.events, [{ kind: 'typing', from: 'alice' }, { kind: 'message', from: 'alice' }])
assert.equal((await api('/api/chat/bob', undefined, alice)).data.messages[0].read, false)
await api('/api/chat/alice', undefined, bob)
await settle()
assert.deepEqual(aliceStream.events, [{ kind: 'read', from: 'bob' }])
assert.deepEqual((await api('/api/chat/bob', undefined, alice)).data.messages.map((m: any) => [m.kind, m.read]), [['text', true]])

// Blocking: bob no longer hears from alice, in either direction, until he unblocks her.
assert.equal((await api('/api/chat/alice/block', {}, bob)).data.blocked, true)
assert.equal((await api('/api/chat/bob', undefined, alice)).data.muted, true)
assert.equal((await api('/api/chat/bob', { text: 'encore moi' }, alice)).status, 403)
assert.equal((await api('/api/chat/alice', { text: 'non' }, bob)).status, 403)
assert.equal((await api('/api/chat/bob/invite', { cadence: 'blitz' }, alice)).status, 403)
bobStream.events.length = 0
await api('/api/chat/bob/typing', {}, alice)
await settle()
assert.deepEqual(bobStream.events, [])
assert.equal((await api('/api/chat/alice/unblock', {}, bob)).data.blocked, false)
assert.equal((await api('/api/chat/bob', { text: 'de retour' }, alice)).status, 200)

// An invitation to play: both players ask the game server for it, once.
assert.equal((await api('/api/chat/bob/invite', { cadence: 'nope' }, alice)).status, 400)
const invited = (await api('/api/chat/bob/invite', { cadence: 'blitz' }, alice)).data.messages.at(-1)
assert.deepEqual([invited.kind, invited.data, invited.mine], ['invite', 'blitz', true])

function client(cookie: string) {
  const ws = new WebSocket(`ws://${host}/ws`, { headers: { cookie } })
  const inbox: any[] = []
  const waiters: [string, (m: any) => void][] = []
  ws.on('message', (d) => {
    const m = JSON.parse(String(d))
    const i = waiters.findIndex(([t]) => t === m.t)
    if (i >= 0) waiters.splice(i, 1)[0][1](m)
    else inbox.push(m)
  })
  const next = (t: string) =>
    new Promise<any>((ok) => {
      const i = inbox.findIndex((m) => m.t === t)
      if (i >= 0) ok(inbox.splice(i, 1)[0])
      else waiters.push([t, ok])
    })
  return { ws, send: (m: object) => ws.send(JSON.stringify(m)), next }
}
const [ca, cb, cc] = [client(alice), client(bob), client(carol)]
await Promise.all([once(ca.ws, 'open'), once(cb.ws, 'open'), once(cc.ws, 'open')])

cc.send({ t: 'seek', challenge: invited.id })
assert.equal((await cc.next('error')).message, 'Match indisponible')
ca.send({ t: 'seek', challenge: invited.id })
await ca.next('waiting')
cb.send({ t: 'seek', challenge: invited.id })
const [ga, gb] = await Promise.all([ca.next('game'), cb.next('game')])
assert.deepEqual([ga.cadence, ga.color !== gb.color], ['blitz', true])
cb.send({ t: 'resign' })
await Promise.all([ca.next('end'), cb.next('end')])
await settle()

// The game left a notice in their conversation, and the invitation cannot be played twice.
const after = (await api('/api/chat/bob', undefined, alice)).data.messages
assert.equal(after.find((m: any) => m.kind === 'invite').data, 'played')
assert.deepEqual([after.at(-1).kind, after.at(-1).text], ['notice', 'Partie terminée : victoire de alice par abandon'])
ca.send({ t: 'seek', challenge: invited.id })
assert.equal((await ca.next('error')).message, 'Match indisponible')

// A tournament that fills up tells each pair of opponents in their own conversation.
const dave = await signup('dave')
const { id } = (await api('/api/tournaments', { name: 'Coupe', cadence: 'blitz', size: 4 }, alice)).data
for (const cookie of [bob, carol, dave]) await api('/api/tournaments/join', { id }, cookie)
const [first] = (await api(`/api/tournaments/detail?id=${id}`, undefined, alice)).data.matches
const cookies: Record<string, string> = { alice, bob, carol, dave }
const notice = (await api(`/api/chat/${first.b}`, undefined, cookies[first.a])).data.messages.at(-1)
assert.deepEqual([notice.kind, notice.text, notice.data], ['notice', 'Tournoi « Coupe » : votre match est prêt', `/tournois/${id}`])

for (const c of [ca, cb, cc]) c.ws.close()
bobStream.close()
aliceStream.close()
await app.close()
console.log('ok')
