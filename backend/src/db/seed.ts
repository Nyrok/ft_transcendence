import { hashPassword } from '../auth/passwords.ts'
import { db } from './client.ts'
import { users } from './schema.ts'

const accounts = [
  { pseudo: 'alice', email: 'alice@test.local', password: 'echecs123' },
  { pseudo: 'bob', email: 'bob@test.local', password: 'echecs123' },
]

for (const account of accounts) {
  const created = await db
    .insert(users)
    .values({ ...account, password: await hashPassword(account.password) })
    .onConflictDoNothing()
    .returning({ id: users.id })
  console.log(created.length ? `created ${account.pseudo} / ${account.password}` : `${account.pseudo} already exists`)
}
process.exit(0)
