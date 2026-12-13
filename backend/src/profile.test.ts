// Profile edit, password change and avatar upload. Run with `npm test`.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'

process.env.DB_PATH = ':memory:'
process.env.UPLOADS_DIR = mkdtempSync(join(tmpdir(), 'avatars-'))
const { server } = await import('./server.ts')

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

const upload = (data: Buffer, cookie: string) =>
  fetch(`${base}/api/avatar`, { method: 'POST', headers: { 'Content-Type': 'image/png', cookie }, body: new Uint8Array(data) })

const signup = async (pseudo: string) =>
  (await api('/api/signup', { pseudo, email: `${pseudo}@test.local`, password: 'echecs123' })).cookie
const alice = await signup('alice')
await signup('bob')

// Profile: validation, uniqueness, then a real change.
assert.equal((await api('/api/profile', { pseudo: 'alice2', email: 'a@test.local' })).status, 401)
assert.equal((await api('/api/profile', { pseudo: 'a', email: 'a@test.local' }, alice)).status, 400)
assert.equal((await api('/api/profile', { pseudo: 'alice2', email: 'nope' }, alice)).status, 400)
assert.equal((await api('/api/profile', { pseudo: 'BOB', email: 'a@test.local' }, alice)).status, 409)
assert.equal((await api('/api/profile', { pseudo: 'alice2', email: 'bob@test.local' }, alice)).status, 409)
const edited = await api('/api/profile', { pseudo: 'alice2', email: 'alice2@test.local' }, alice)
assert.deepEqual([edited.status, edited.data.pseudo, edited.data.email], [200, 'alice2', 'alice2@test.local'])
assert.equal((await api('/api/profile', { pseudo: 'alice2', email: 'alice2@test.local' }, alice)).status, 200) // unchanged is fine

// Password: the current one is required, other sessions are closed.
const other = (await api('/api/login', { pseudo: 'alice2', password: 'echecs123' })).cookie
assert.equal((await api('/api/profile/password', { current: 'wrong1234', password: 'nouveau123' }, alice)).status, 403)
assert.equal((await api('/api/profile/password', { current: 'echecs123', password: 'court' }, alice)).status, 400)
assert.equal((await api('/api/profile/password', { current: 'echecs123', password: 'nouveau123' }, alice)).status, 200)
assert.equal((await api('/api/me', undefined, other)).data, null)
assert.equal((await api('/api/me', undefined, alice)).data.pseudo, 'alice2')
assert.equal((await api('/api/login', { pseudo: 'alice2', password: 'nouveau123' })).status, 200)

// Avatar: default, wrong type, too big, upload, replace, serve, remove.
assert.equal((await api('/api/me', undefined, alice)).data.avatar, null)
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)])
assert.equal((await upload(png, '')).status, 401)
assert.equal((await upload(Buffer.from('<svg onload="alert(1)"/>'), alice)).status, 415)
assert.equal((await upload(Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]), alice).catch(() => ({ status: 413 }))).status, 413)

const first = (await (await upload(png, alice)).json()).avatar
assert.match(first, /^\/api\/avatars\/1-[a-f0-9]{16}\.png$/)
const second = (await (await upload(png, alice)).json()).avatar
assert.notEqual(first, second)
assert.deepEqual(readdirSync(process.env.UPLOADS_DIR), [second.split('/').at(-1)]) // old file deleted

const served = await fetch(base + second, { headers: { cookie: alice } })
assert.deepEqual([served.status, served.headers.get('content-type')], [200, 'image/png'])
assert.deepEqual(Buffer.from(await served.arrayBuffer()), png)
assert.equal((await fetch(base + second)).status, 401)
assert.equal((await fetch(`${base}/api/avatars/..%2Fdata.db`, { headers: { cookie: alice } })).status, 404)

assert.equal((await api('/api/avatar/remove', {}, alice)).data.avatar, null)
assert.deepEqual(readdirSync(process.env.UPLOADS_DIR), [])

server.close()
rmSync(process.env.UPLOADS_DIR, { recursive: true })
console.log('ok')
