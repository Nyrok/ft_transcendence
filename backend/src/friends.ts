import type { IncomingMessage, ServerResponse } from 'node:http'
import { avatarUrl, db, lastSeen, rules, sessionUser, type Player } from './db.ts'
import { presence } from './games.ts'
import { json, readBody, type Route } from './http.ts'

/** A friend who made a request in the last 30 s counts as online, even outside a game. */
const ONLINE_MS = 30_000
const ORDER = { playing: 0, online: 1, offline: 2 }

type Row = { id: number; pseudo: string; elo: number; avatar: string | null; status: 'pending' | 'accepted'; mine: number }

function status(id: number): keyof typeof ORDER {
  const live = presence(id)
  if (live !== 'offline') return live
  return Date.now() - (lastSeen.get(id) ?? 0) < ONLINE_MS ? 'online' : 'offline'
}

/** Friends with their status, requests received and requests sent, as sent to the frontend. */
export function friendList(me: number) {
  const rows = db
    .prepare(
      `SELECT u.id, u.pseudo, u.elo, u.avatar, f.status, f.requester_id = $me AS mine
       FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = $me THEN f.addressee_id ELSE f.requester_id END
       WHERE $me IN (f.requester_id, f.addressee_id)
       ORDER BY u.pseudo`,
    )
    .all({ $me: me }) as Row[]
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
  const me = sessionUser(req)
  if (!me) return void json(res, 401, { error: 'Connexion requise' })
  const b = await readBody(req)
  if (!b || !rules.pseudo(b.pseudo)) return void json(res, 400, { error: 'Pseudo invalide' })
  const other = db.prepare('SELECT id FROM users WHERE pseudo = ?').get(b.pseudo as string) as { id: number } | undefined
  if (!other) return void json(res, 404, { error: 'Aucun joueur avec ce pseudo' })
  if (other.id === me.id) return void json(res, 400, { error: 'Vous ne pouvez pas vous ajouter vous-même' })
  return [me, other.id]
}

const link = (a: number, b: number) =>
  db.prepare('SELECT status FROM friendships WHERE requester_id = ? AND addressee_id = ?').get(a, b) as
    | { status: 'pending' | 'accepted' }
    | undefined

export const friendRoutes: Record<string, Route> = {
  'GET /api/friends'(req, res) {
    const me = sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    json(res, 200, friendList(me.id))
  },

  // Sending a request to someone who already asked you accepts theirs.
  async 'POST /api/friends/request'(req, res) {
    const p = await pair(req, res)
    if (!p) return
    const [me, other] = p
    // Reads and writes below have no await in between: atomic on the single Node thread.
    const sent = link(me.id, other)
    if (sent) return json(res, 409, { error: sent.status === 'accepted' ? 'Déjà dans vos amis' : 'Demande déjà envoyée' })
    const received = link(other, me.id)
    if (received?.status === 'accepted') return json(res, 409, { error: 'Déjà dans vos amis' })
    if (received) db.prepare(`UPDATE friendships SET status = 'accepted' WHERE requester_id = ? AND addressee_id = ?`).run(other, me.id)
    else db.prepare('INSERT INTO friendships (requester_id, addressee_id) VALUES (?, ?)').run(me.id, other)
    json(res, 200, friendList(me.id))
  },

  async 'POST /api/friends/accept'(req, res) {
    const p = await pair(req, res)
    if (!p) return
    const [me, other] = p
    const { changes } = db
      .prepare(`UPDATE friendships SET status = 'accepted' WHERE requester_id = ? AND addressee_id = ? AND status = 'pending'`)
      .run(other, me.id)
    if (!changes) return json(res, 404, { error: 'Aucune demande de ce joueur' })
    json(res, 200, friendList(me.id))
  },

  // Removes a friend, declines a request received or cancels a request sent.
  async 'POST /api/friends/remove'(req, res) {
    const p = await pair(req, res)
    if (!p) return
    const [me, other] = p
    const { changes } = db
      .prepare('DELETE FROM friendships WHERE (requester_id = $a AND addressee_id = $b) OR (requester_id = $b AND addressee_id = $a)')
      .run({ $a: me.id, $b: other })
    if (!changes) return json(res, 404, { error: 'Ce joueur n’est pas dans vos amis' })
    json(res, 200, friendList(me.id))
  },
}
