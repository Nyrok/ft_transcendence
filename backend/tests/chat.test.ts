// Direct messages and public profiles. Run with `npm test`.
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'

process.env.DB_PATH = ':memory:'
const { app } = await import('../src/app.ts')

await app.listen({ port: 0 })
const base = `http://localhost:${(app.server.address() as AddressInfo).port}`

async function api(path: string, body?: object, cookie = '') {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', cookie },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '', data: await res.json() }
}

const signup = async (pseudo: string) =>
  (await api('/api/signup', { pseudo, email: `${pseudo}@test.local`, password: 'echecs123' })).cookie
const [alice, bob, carol] = [await signup('alice'), await signup('bob'), await signup('carol')]

// Chat: only logged in, never with yourself or a stranger to the database.
assert.equal((await api('/api/chat')).status, 401)
assert.equal((await api('/api/chat/bob', { text: 'salut' })).status, 401)
assert.equal((await api('/api/chat/alice', { text: 'moi' }, alice)).status, 400)
assert.equal((await api('/api/chat/nobody', { text: 'hey' }, alice)).status, 404)
assert.equal((await api('/api/chat/bob', { text: '   ' }, alice)).status, 400)
assert.equal((await api('/api/chat/bob', { text: 'x'.repeat(501) }, alice)).status, 400)
assert.deepEqual((await api('/api/chat', undefined, alice)).data, [])

const sent = await api('/api/chat/BOB', { text: '  Une partie ?  ' }, alice)
assert.equal(sent.status, 200)
assert.equal(sent.data.player.pseudo, 'bob')
assert.equal(sent.data.messages.length, 1)
assert.equal(sent.data.messages[0].text, 'Une partie ?')
assert.equal(sent.data.messages[0].mine, true)
assert.match(sent.data.messages[0].date, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)

// bob sees one unread message until he opens the conversation.
const inbox = (await api('/api/chat', undefined, bob)).data
assert.equal(inbox.length, 1)
assert.equal(inbox[0].pseudo, 'alice')
assert.equal(inbox[0].unread, 1)
assert.deepEqual(inbox[0].last, { text: 'Une partie ?', mine: false, date: sent.data.messages[0].date })
const opened = (await api('/api/chat/alice', undefined, bob)).data
assert.deepEqual(opened.messages.map((m: { mine: boolean }) => m.mine), [false])
assert.equal((await api('/api/chat', undefined, bob)).data[0].unread, 0)

// Replies come in order, and the newest conversation is listed first.
await api('/api/chat/alice', { text: 'Avec plaisir' }, bob)
await api('/api/chat/alice', { text: 'Coucou' }, carol)
const thread = (await api('/api/chat/bob', undefined, alice)).data.messages
assert.deepEqual(thread.map((m: { text: string; mine: boolean }) => [m.text, m.mine]), [['Une partie ?', true], ['Avec plaisir', false]])
assert.deepEqual((await api('/api/chat', undefined, alice)).data.map((c: { pseudo: string }) => c.pseudo), ['carol', 'bob'])
assert.deepEqual((await api('/api/chat/alice', undefined, carol)).data.messages.length, 1)
assert.deepEqual((await api('/api/chat', undefined, bob)).data.map((c: { pseudo: string }) => c.pseudo), ['alice'])

// Public profile: no email, and where the two players stand.
assert.equal((await api('/api/players/bob')).status, 401)
assert.equal((await api('/api/players/nobody', undefined, alice)).status, 404)
const bobSeen = (await api('/api/players/Bob', undefined, alice)).data
assert.equal(bobSeen.pseudo, 'bob')
assert.equal(bobSeen.email, undefined)
assert.equal(bobSeen.elo, 1200)
assert.equal(bobSeen.friendship, 'none')
assert.equal(bobSeen.status, 'online')
assert.deepEqual(bobSeen.stats, { games: 0, draws: 0, wins: 0, losses: 0, best: 1200 })
assert.deepEqual(bobSeen.history, [])
assert.equal((await api('/api/players/alice', undefined, alice)).data.friendship, null)

await api('/api/friends/request', { pseudo: 'bob' }, alice)
assert.equal((await api('/api/players/bob', undefined, alice)).data.friendship, 'outgoing')
assert.equal((await api('/api/players/alice', undefined, bob)).data.friendship, 'incoming')
await api('/api/friends/accept', { pseudo: 'alice' }, bob)
assert.equal((await api('/api/players/bob', undefined, alice)).data.friendship, 'friends')

await app.close()
console.log('ok')
