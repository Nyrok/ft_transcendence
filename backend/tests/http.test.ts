// Refusals the web client asks to read from the body. Run with `npm test`.
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'

process.env.DB_PATH = ':memory:'
const { app } = await import('../src/app.ts')

await app.listen({ port: 0 })
const base = `http://localhost:${(app.server.address() as AddressInfo).port}`

async function login(body: object, headers: Record<string, string> = {}) {
  const res = await fetch(base + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  return { status: res.status, data: await res.json() }
}

const quiet = { 'X-Quiet-Errors': '1' }
const wrong = { pseudo: 'personne', password: 'echecs123' }

const plain = await login(wrong)
assert.equal(plain.status, 401)
assert.ok(plain.data.error)
assert.deepEqual(await login(wrong, quiet), { status: 200, data: plain.data })

assert.equal((await login({})).status, 400)
const invalid = await login({}, quiet)
assert.equal(invalid.status, 200)
assert.ok(invalid.data.error)

await app.close()
console.log('ok')
