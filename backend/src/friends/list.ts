import { sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { avatarUrl } from '../users/avatarFiles.ts'
import { STATUS_ORDER, statusOf } from './presence.ts'

type Row = { id: number; pseudo: string; elo: number; avatar: string | null; status: 'pending' | 'accepted'; mine: boolean }

const card = (row: Row) => ({ pseudo: row.pseudo, elo: row.elo, avatar: avatarUrl(row.avatar) })

export async function friendList(me: number) {
  const { rows } = await db.execute<Row>(sql`
    SELECT u.id, u.pseudo, u.elo, u.avatar, f.status, f.requester_id = ${me} AS mine
    FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = ${me} THEN f.addressee_id ELSE f.requester_id END
    WHERE ${me} IN (f.requester_id, f.addressee_id)
    ORDER BY u.pseudo`)
  const pending = rows.filter((row) => row.status === 'pending')
  return {
    friends: rows
      .filter((row) => row.status === 'accepted')
      .map((row) => ({ ...card(row), status: statusOf(row.id) }))
      .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]),
    incoming: pending.filter((row) => !row.mine).map(card),
    outgoing: pending.filter((row) => row.mine).map(card),
  }
}

export type Friendship = 'friends' | 'incoming' | 'outgoing' | 'none'

// Where two players stand, seen from me.
export async function friendship(me: number, other: number): Promise<Friendship> {
  const { rows } = await db.execute<{ status: 'pending' | 'accepted'; mine: boolean }>(sql`
    SELECT status, requester_id = ${me} AS mine FROM friendships
    WHERE (requester_id = ${me} AND addressee_id = ${other}) OR (requester_id = ${other} AND addressee_id = ${me})`)
  const [link] = rows
  if (!link) return 'none'
  if (link.status === 'accepted') return 'friends'
  return link.mine ? 'outgoing' : 'incoming'
}
