import { and, eq, sql } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { messages } from '../db/schema.ts'
import { badRequest } from '../http/errors.ts'
import { getPlayer } from '../users/players.ts'
import { assertCanWrite } from './blocks.ts'
import { tell } from './events.ts'

export const MAX_LENGTH = 500
const HISTORY = 100

export type Kind = 'text' | 'invite' | 'notice'
export type Message = { id: number; mine: boolean; text: string; kind: Kind; data: string | null; read: boolean; date: string }

// ISO in UTC, whatever the driver does with timestamps.
export const isoDate = (column: string) => sql.raw(`to_char(${column}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`)

// The last messages between two players, oldest first. Reading them marks them as read.
export async function conversation(me: number, other: number) {
  const seen = await db
    .update(messages)
    .set({ read: true })
    .where(and(eq(messages.senderId, other), eq(messages.recipientId, me), eq(messages.read, false)))
    .returning({ id: messages.id })
  if (seen.length) tell(other, { kind: 'read', from: (await getPlayer(me)).pseudo })

  const { rows } = await db.execute<Message>(sql`
    SELECT id, sender_id = ${me} AS mine, text, kind, data, read, ${isoDate('sent_at')} AS date
    FROM (SELECT * FROM messages
          WHERE (sender_id = ${me} AND recipient_id = ${other}) OR (sender_id = ${other} AND recipient_id = ${me})
          ORDER BY id DESC LIMIT ${HISTORY}) last
    ORDER BY id`)
  return rows
}

// Every message goes through here, so the recipient's open chat hears about it at once.
export async function post(senderId: number, recipientId: number, text: string, kind: Kind = 'text', data: string | null = null, tx: Tx = db) {
  const [saved] = await tx.insert(messages).values({ senderId, recipientId, text, kind, data }).returning({ id: messages.id })
  const [sender, recipient] = [await getPlayer(senderId, tx), await getPlayer(recipientId, tx)]
  tell(recipientId, { kind: 'message', from: sender.pseudo })
  // A notice is not written by its sender: their chat has to hear about it too.
  if (kind === 'notice') tell(senderId, { kind: 'message', from: recipient.pseudo })
  return saved.id
}

export async function send(me: number, other: number, text: string) {
  const clean = text.trim()
  if (!clean) throw badRequest('Message vide')
  if (clean.length > MAX_LENGTH) throw badRequest(`Message trop long : ${MAX_LENGTH} caractères maximum`)
  await assertCanWrite(me, other)
  await post(me, other, clean)
}
