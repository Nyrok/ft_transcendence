// Test accounts for local development. Run with `npm run seed` (also done by `npm run dev`).
import { db, hashPassword } from './db.ts'
import { users } from './schema.ts'

const accounts = [
  { pseudo: 'alice', email: 'alice@test.local', password: 'echecs123' },
  { pseudo: 'bob', email: 'bob@test.local', password: 'echecs123' },
]

for (const a of accounts) {
  const created = await db
    .insert(users)
    .values({ ...a, password: await hashPassword(a.password) })
    .onConflictDoNothing()
    .returning({ id: users.id })
  console.log(created.length ? `created ${a.pseudo} / ${a.password}` : `${a.pseudo} already exists`)
}
process.exit(0)
