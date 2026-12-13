// Friends: request, accept, decline, remove and online status. Run with `npm test`.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'

process.env.DB_PATH = ':memory:'
const { server } = await import('./server.ts')
const { lastSeen } = await import('./db.ts')

server.listen(0)
await once(server, 'listening')
const base = `http://localhost:${(server.address() as AddressInfo).port}`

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

assert.equal((await api('/api/friends')).status, 401)
assert.equal((await api('/api/friends/request', { pseudo: 'bob' })).status, 401)
assert.equal((await api('/api/friends/request', { pseudo: 'b!' }, alice)).status, 400)
assert.equal((await api('/api/friends/request', { pseudo: 'nobody' }, alice)).status, 404)
assert.equal((await api('/api/friends/request', { pseudo: 'alice' }, alice)).status, 400)

// alice -> bob, then bob accepts.
const sent = await api('/api/friends/request', { pseudo: 'bob' }, alice)
assert.equal(sent.status, 200)
assert.deepEqual(sent.data, { friends: [], incoming: [], outgoing: [{ pseudo: 'bob', elo: 1200, avatar: null }] })
assert.equal((await api('/api/friends/request', { pseudo: 'BOB' }, alice)).status, 409)
assert.deepEqual((await api('/api/friends', undefined, bob)).data.incoming, [{ pseudo: 'alice', elo: 1200, avatar: null }])
assert.equal((await api('/api/friends/accept', { pseudo: 'carol' }, bob)).status, 404)
const accepted = await api('/api/friends/accept', { pseudo: 'alice' }, bob)
assert.deepEqual(accepted.data, { friends: [{ pseudo: 'alice', elo: 1200, avatar: null, status: 'online' }], incoming: [], outgoing: [] })
assert.equal((await api('/api/friends/request', { pseudo: 'alice' }, bob)).status, 409)

// Offline once the friend has made no request for a while.
lastSeen.delete(1)
assert.equal((await api('/api/friends', undefined, bob)).data.friends[0].status, 'offline')

// Crossed requests: carol -> alice, then alice -> carol accepts it.
await api('/api/friends/request', { pseudo: 'alice' }, carol)
const crossed = await api('/api/friends/request', { pseudo: 'carol' }, alice)
assert.deepEqual(crossed.data.friends.map((f: { pseudo: string }) => f.pseudo).sort(), ['bob', 'carol'])

// Remove works from both sides, and for pending requests.
assert.deepEqual((await api('/api/friends/remove', { pseudo: 'alice' }, carol)).data.friends, [])
assert.equal((await api('/api/friends/remove', { pseudo: 'alice' }, carol)).status, 404)
await api('/api/friends/request', { pseudo: 'carol' }, bob)
assert.deepEqual((await api('/api/friends/remove', { pseudo: 'bob' }, carol)).data.incoming, [])
assert.deepEqual((await api('/api/friends', undefined, bob)).data.outgoing, [])

server.close()
console.log('ok')
