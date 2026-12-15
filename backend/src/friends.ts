import type { IncomingMessage, ServerResponse } from 'node:http'
import { and, eq, or, sql } from 'drizzle-orm'
import { avatarUrl, db, lastSeen, rules, same, sessionUser, type Player, type Tx } from './db.ts'
import { friendships, users } from './schema.ts'
import { presence } from './games.ts'
import { json, readBody, type Route } from './http.ts'

/** A friend who made a request in the last 30 s counts as online, even outside a game. */
const ONLINE_MS = 30_000
const ORDER = { playing: 0, online: 1, offline: 2 }

type Row = { id: number; pseudo: string; elo: number; avatar: string | null; status: 'pending' | 'accepted'; mine: boolean }

function status(id: number): keyof typeof ORDER {
  const live = presence(id)
  if (live !== 'offline') return live
  return Date.now() - (lastSeen.get(id) ?? 0) < ONLINE_MS ? 'online' : 'offline'
}

/** Friends with their status, requests received and requests sent, as sent to the frontend. */
export async function friendList(me: number) {
  const { rows } = await db.execute<Row>(sql`
    SELECT u.id, u.pseudo, u.elo, u.avatar, f.status, f.requester_id = ${me} AS mine
    FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = ${me} THEN f.addressee_id ELSE f.requester_id END
    WHERE ${me} IN (f.requester_id, f.addressee_id)
    ORDER BY u.pseudo`)
  const card = (r: Row) => ({ pseudo: r.pseudo, elo: r.elo, avatar: avatarUrl(r.avatar) })
  return {
    friends: rows
      .filter((r) => r.status === 'accepted')
      .map((r) => ({ ...card(r), status: status(r.id) }))
      .sort((a, b) => ORDER[a.status] - ORDER[b.status]),
    incoming: rows.filter((r) => r.status === 'pending' && !r.mine).map(card),
    outgoing: rows.filter((r) => r.status === 'pending' && r.mine).map(card),
  }
}

/** Logged-in user and the player named by `pseudo` in the body, or an error already sent. */
async function pair(req: IncomingMessage, res: ServerResponse): Promise<[Player, number] | undefined> {
  const me = await sessionUser(req)
  if (!me) return void json(res, 401, { error: 'Connexion requise' })
  const b = await readBody(req)
  if (!b || !rules.pseudo(b.pseudo)) return void json(res, 400, { error: 'Pseudo invalide' })
  const [other] = await db.select({ id: users.id }).from(users).where(same(users.pseudo, b.pseudo as string))
  if (!other) return void json(res, 404, { error: 'Aucun joueur avec ce pseudo' })
  if (other.id === me.id) return void json(res, 400, { error: 'Vous ne pouvez pas vous ajouter vous-même' })
  return [me, other.id]
}

/** The request or friendship from `a` to `b`. */
const from = (a: number, b: number) => and(eq(friendships.requesterId, a), eq(friendships.addresseeId, b))
const link = async (tx: Tx, a: number, b: number) => (await tx.select({ status: friendships.status }).from(friendships).where(from(a, b)))[0]

export const friendRoutes: Record<string, Route> = {
  async 'GET /api/friends'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    json(res, 200, await friendList(me.id))
  },

  // Sending a request to someone who already asked you accepts theirs.
  async 'POST /api/friends/request'(req, res) {
    const p = await pair(req, res)
    if (!p) return
    const [me, other] = p
    const error = await db.transaction(async (tx) => {
      // One request at a time per pair of players, so two crossed requests cannot both be inserted.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${Math.min(me.id, other)}, ${Math.max(me.id, other)})`)
      const sent = await link(tx, me.id, other)
      if (sent) return sent.status === 'accepted' ? 'Déjà dans vos amis' : 'Demande déjà envoyée'
      const received = await link(tx, other, me.id)
      if (received?.status === 'accepted') return 'Déjà dans vos amis'
      if (received) await tx.update(friendships).set({ status: 'accepted' }).where(from(other, me.id))
      else await tx.insert(friendships).values({ requesterId: me.id, addresseeId: other })
    })
    if (error) return json(res, 409, { error })
    json(res, 200, await friendList(me.id))
  },

  async 'POST /api/friends/accept'(req, res) {
    const p = await pair(req, res)
    if (!p) return
    const [me, other] = p
    const changed = await db
      .update(friendships)
      .set({ status: 'accepted' })
      .where(and(from(other, me.id), eq(friendships.status, 'pending')))
      .returning({ id: friendships.requesterId })
    if (!changed.length) return json(res, 404, { error: 'Aucune demande de ce joueur' })
    json(res, 200, await friendList(me.id))
  },

  // Removes a friend, declines a request received or cancels a request sent.
  async 'POST /api/friends/remove'(req, res) {
    const p = await pair(req, res)
    if (!p) return
    const [me, other] = p
    const removed = await db
      .delete(friendships)
      .where(or(from(me.id, other), from(other, me.id)))
      .returning({ id: friendships.requesterId })
    if (!removed.length) return json(res, 404, { error: 'Ce joueur n’est pas dans vos amis' })
    json(res, 200, await friendList(me.id))
  },
}
