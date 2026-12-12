// Test accounts for local development. Run with `npm run seed` (also done by `npm run dev`).
import { db, hashPassword } from './db.ts'

const accounts = [
  { pseudo: 'alice', email: 'alice@test.local', password: 'echecs123' },
  { pseudo: 'bob', email: 'bob@test.local', password: 'echecs123' },
]

const insert = db.prepare('INSERT OR IGNORE INTO users (pseudo, email, password) VALUES (?, ?, ?)')
for (const a of accounts) {
  const { changes } = insert.run(a.pseudo, a.email, await hashPassword(a.password))
  console.log(changes ? `created ${a.pseudo} / ${a.password}` : `${a.pseudo} already exists`)
}
