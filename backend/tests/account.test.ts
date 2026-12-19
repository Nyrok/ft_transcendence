// Account deletion. Run with `npm test`.
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'

process.env.DB_PATH = ':memory:'
const { app } = await import('../src/app.ts')
const { active } = await import('../src/games/registry.ts')
const { outbox } = await import('../src/mail/send.ts')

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
const [alice, bob] = [await signup('alice'), await signup('bob')]

await api('/api/friends/request', { pseudo: 'bob' }, alice)
await api('/api/friends/accept', { pseudo: 'alice' }, bob)
await api('/api/chat/bob', { text: 'salut' }, alice)
const created = await api('/api/tournaments', { name: 'Coupe', cadence: 'blitz', size: 4 }, alice)
assert.equal(created.status, 200)

assert.equal((await api('/api/account/delete', { password: 'echecs123' })).status, 401)
assert.equal((await api('/api/account/delete', { password: 'mauvais123' }, alice)).status, 403)

// Not while a game is running.
active.set(1, {} as never)
assert.equal((await api('/api/account/delete', { password: 'echecs123' }, alice)).status, 409)
active.delete(1)

const deleted = await api('/api/account/delete', { password: 'echecs123' }, alice)
assert.deepEqual([outbox.at(-1)?.to, outbox.at(-1)?.subject], ['alice@test.local', 'Votre compte a été supprimé'])
assert.equal(deleted.status, 200)
assert.match(deleted.cookie, /^sid=$/)

// Logged out everywhere, unable to log in, gone from the other players' views.
assert.equal((await api('/api/me', undefined, alice)).data, null)
assert.equal((await api('/api/login', { pseudo: 'alice', password: 'echecs123' })).status, 401)
assert.equal((await api('/api/login', { pseudo: 'alice@test.local', password: 'echecs123' })).status, 401)
assert.equal((await api('/api/players/alice', undefined, bob)).status, 404)
assert.deepEqual((await api('/api/friends', undefined, bob)).data.friends, [])
assert.deepEqual((await api('/api/chat', undefined, bob)).data, [])
assert.deepEqual((await api('/api/leaderboard', undefined, bob)).data.map((p: { pseudo: string }) => p.pseudo), ['bob'])
assert.equal((await api('/api/tournaments/detail?id=' + created.data.id, undefined, bob)).status, 404)

// The pseudo and the email are free again.
assert.ok(await signup('alice'))

await app.close()
console.log('ok')
