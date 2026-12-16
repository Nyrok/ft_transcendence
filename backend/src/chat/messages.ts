import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { messages } from '../db/schema.ts'
import { badRequest } from '../http/errors.ts'

export const MAX_LENGTH = 500
const HISTORY = 100

export type Message = { id: number; mine: boolean; text: string; date: string }

// ISO in UTC, whatever the driver does with timestamps.
export const isoDate = (column: string) => sql.raw(`to_char(${column}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`)

// The last messages between two players, oldest first. Reading them marks them as read.
export async function conversation(me: number, other: number) {
  await db
    .update(messages)
    .set({ read: true })
    .where(and(eq(messages.senderId, other), eq(messages.recipientId, me), eq(messages.read, false)))
  const { rows } = await db.execute<Message>(sql`
    SELECT id, sender_id = ${me} AS mine, text, ${isoDate('sent_at')} AS date
    FROM (SELECT * FROM messages
          WHERE (sender_id = ${me} AND recipient_id = ${other}) OR (sender_id = ${other} AND recipient_id = ${me})
          ORDER BY id DESC LIMIT ${HISTORY}) last
    ORDER BY id`)
  return rows
}

export async function send(me: number, other: number, text: string) {
  const clean = text.trim()
  if (!clean) throw badRequest('Message vide')
  if (clean.length > MAX_LENGTH) throw badRequest(`Message trop long : ${MAX_LENGTH} caractères maximum`)
  await db.insert(messages).values({ senderId: me, recipientId: other, text: clean })
}
