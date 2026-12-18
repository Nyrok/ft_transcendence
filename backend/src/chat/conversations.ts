import { sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { statusOf } from '../friends/presence.ts'
import { avatarUrl } from '../users/avatarFiles.ts'
import { isoDate } from './messages.ts'

type Row = { id: number; pseudo: string; avatar: string | null; text: string; mine: boolean; date: string; unread: number }

// One entry per player you exchanged with, the most recent conversation first.
export async function conversations(me: number) {
  const { rows } = await db.execute<Row>(sql`
    SELECT u.id, u.pseudo, u.avatar, last.text, last.mine, ${isoDate('last.sent_at')} AS date,
           (SELECT COUNT(*)::int FROM messages m WHERE m.sender_id = u.id AND m.recipient_id = ${me} AND NOT m.read) AS unread
    FROM (SELECT DISTINCT ON (other) id, text, sent_at, sender_id = ${me} AS mine,
                 CASE WHEN sender_id = ${me} THEN recipient_id ELSE sender_id END AS other
          FROM messages WHERE ${me} IN (sender_id, recipient_id)
          ORDER BY other, id DESC) last
    JOIN users u ON u.id = last.other
    ORDER BY last.id DESC`)
  return rows.map(({ id, avatar, text, mine, date, ...rest }) => ({
    ...rest,
    avatar: avatarUrl(avatar),
    status: statusOf(id),
    last: { text, mine, date },
  }))
}
