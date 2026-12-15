import { avatarUrl, db, sessionUser } from './db.ts'
import { matches } from './games.ts'
import { json, readBody, type Route } from './http.ts'

// Single-elimination tournaments of 4 or 8 players. Tables are in db.ts.
// A tournament fills up, starts by itself, and each match is an ordinary rated game
// started by the game server once both players ask for it (see `matches` in games.ts).

const CADENCES = ['bullet', 'blitz', 'rapide']
const SIZES = [4, 8]

type Tournament = { id: number; name: string; cadence: string; size: number; status: 'open' | 'running' | 'done'; creator_id: number; winner_id: number | null }
type Match = { id: number; tournament_id: number; round: number; slot: number; a_id: number | null; b_id: number | null; winner_id: number | null }

const find = (id: unknown) => (typeof id === 'number' ? (db.prepare('SELECT * FROM tournaments WHERE id = ?').get(id) as Tournament | undefined) : undefined)
const pseudo = (id: number | null) => (id === null ? null : (db.prepare('SELECT pseudo FROM users WHERE id = ?').get(id) as { pseudo: string }).pseudo)

/** Draws the bracket: random pairings for round 1, empty matches for the rounds after. */
function start(t: Tournament) {
  const ids = (db.prepare('SELECT user_id FROM tournament_players WHERE tournament_id = ?').all(t.id) as { user_id: number }[]).map((r) => r.user_id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  const add = db.prepare('INSERT INTO tournament_matches (tournament_id, round, slot, a_id, b_id) VALUES (?, ?, ?, ?, ?)')
  for (let round = 1, count = t.size / 2; count >= 1; round++, count /= 2)
    for (let slot = 0; slot < count; slot++) add.run(t.id, round, slot, round === 1 ? ids[2 * slot] : null, round === 1 ? ids[2 * slot + 1] : null)
  db.prepare(`UPDATE tournaments SET status = 'running' WHERE id = ?`).run(t.id)
}

// The game server asks who plays a match, and reports its winner (inside its own transaction).
matches.info = (id) => {
  const m = db
    .prepare(
      `SELECT m.a_id, m.b_id, t.cadence FROM tournament_matches m JOIN tournaments t ON t.id = m.tournament_id
       WHERE m.id = ? AND m.winner_id IS NULL AND m.a_id IS NOT NULL AND m.b_id IS NOT NULL`,
    )
    .get(id) as { a_id: number; b_id: number; cadence: string } | undefined
  return m && { players: [m.a_id, m.b_id], cadence: m.cadence }
}

matches.ended = (id, winner, game) => {
  const m = db.prepare('SELECT * FROM tournament_matches WHERE id = ? AND winner_id IS NULL').get(id) as Match | undefined
  if (!m) return
  db.prepare('UPDATE tournament_matches SET winner_id = ?, game_id = ? WHERE id = ?').run(winner, game, id)
  // The winner takes seat a or b of the next round, depending on which half of the pair it comes from.
  const seat = m.slot % 2 === 0 ? 'a_id' : 'b_id'
  const next = db.prepare(`UPDATE tournament_matches SET ${seat} = ? WHERE tournament_id = ? AND round = ? AND slot = ?`).run(winner, m.tournament_id, m.round + 1, m.slot >> 1)
  if (!next.changes) db.prepare(`UPDATE tournaments SET status = 'done', winner_id = ? WHERE id = ?`).run(winner, m.tournament_id)
}

function list(me: number) {
  return db
    .prepare(
      `SELECT t.id, t.name, t.cadence, t.size, t.status, w.pseudo AS winner,
              (SELECT COUNT(*) FROM tournament_players p WHERE p.tournament_id = t.id) AS players,
              EXISTS (SELECT 1 FROM tournament_players p WHERE p.tournament_id = t.id AND p.user_id = ?) AS joined
       FROM tournaments t LEFT JOIN users w ON w.id = t.winner_id
       ORDER BY CASE t.status WHEN 'running' THEN 0 WHEN 'open' THEN 1 ELSE 2 END, t.id DESC LIMIT 50`,
    )
    .all(me)
    .map((t) => ({ ...t, joined: !!t.joined }))
}

/** One tournament with its players and its bracket, as sent to the frontend. */
function detail(t: Tournament, me: number) {
  const players = (
    db
      .prepare('SELECT u.id, u.pseudo, u.elo, u.avatar FROM tournament_players p JOIN users u ON u.id = p.user_id WHERE p.tournament_id = ? ORDER BY u.elo DESC, u.pseudo')
      .all(t.id) as { id: number; pseudo: string; elo: number; avatar: string | null }[]
  ).map((p) => ({ id: p.id, pseudo: p.pseudo, elo: p.elo, avatar: avatarUrl(p.avatar) }))
  const name = (id: number | null) => players.find((p) => p.id === id)?.pseudo ?? null
  const bracket = (db.prepare('SELECT * FROM tournament_matches WHERE tournament_id = ? ORDER BY round, slot').all(t.id) as Match[]).map((m) => ({
    id: m.id,
    round: m.round,
    slot: m.slot,
    a: name(m.a_id),
    b: name(m.b_id),
    winner: name(m.winner_id),
    // The viewer's own match that can be played now.
    mine: m.winner_id === null && m.a_id !== null && m.b_id !== null && (m.a_id === me || m.b_id === me),
  }))
  return {
    id: t.id,
    name: t.name,
    cadence: t.cadence,
    size: t.size,
    status: t.status,
    creator: pseudo(t.creator_id),
    winner: pseudo(t.winner_id),
    joined: players.some((p) => p.id === me),
    players: players.map(({ id: _, ...p }) => p),
    matches: bracket,
  }
}

function join(t: Tournament, user: number) {
  db.prepare('INSERT OR IGNORE INTO tournament_players (tournament_id, user_id) VALUES (?, ?)').run(t.id, user)
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM tournament_players WHERE tournament_id = ?').get(t.id) as { n: number }
  if (n === t.size) start(t)
}

/** Runs a write on an open tournament named by `id` in the body. No await inside: atomic on the single Node thread. */
const onOpen =
  (action: (t: Tournament, me: number) => unknown): Route =>
  async (req, res) => {
    const me = sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const t = find((await readBody(req))?.id)
    if (!t) return json(res, 404, { error: 'Tournoi introuvable' })
    if (t.status !== 'open') return json(res, 409, { error: 'Les inscriptions sont closes' })
    action(t, me.id)
    const after = find(t.id)
    json(res, 200, after ? detail(after, me.id) : null)
  }

export const tournamentRoutes: Record<string, Route> = {
  'GET /api/tournaments'(req, res) {
    const me = sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    json(res, 200, list(me.id))
  },

  'GET /api/tournaments/detail'(req, res) {
    const me = sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const t = find(Number(new URL(req.url ?? '/', 'http://x').searchParams.get('id')))
    if (!t) return json(res, 404, { error: 'Tournoi introuvable' })
    json(res, 200, detail(t, me.id))
  },

  async 'POST /api/tournaments'(req, res) {
    const me = sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const b = await readBody(req)
    const name = typeof b?.name === 'string' ? b.name.trim() : ''
    if (name.length < 3 || name.length > 40) return json(res, 400, { error: 'Nom du tournoi : 3 à 40 caractères' })
    if (!CADENCES.includes(b?.cadence as string)) return json(res, 400, { error: 'Cadence inconnue' })
    if (!SIZES.includes(b?.size as number)) return json(res, 400, { error: 'Un tournoi compte 4 ou 8 joueurs' })
    const { lastInsertRowid } = db.prepare('INSERT INTO tournaments (name, cadence, size, creator_id) VALUES (?, ?, ?, ?)').run(name, b!.cadence as string, b!.size as number, me.id)
    const t = find(Number(lastInsertRowid))!
    join(t, me.id)
    json(res, 200, detail(t, me.id))
  },

  'POST /api/tournaments/join': onOpen(join),

  // Leaving is only possible before the start. An empty tournament is removed.
  'POST /api/tournaments/leave': onOpen((t, me) => {
    db.prepare('DELETE FROM tournament_players WHERE tournament_id = ? AND user_id = ?').run(t.id, me)
    db.prepare('DELETE FROM tournaments WHERE id = ? AND NOT EXISTS (SELECT 1 FROM tournament_players WHERE tournament_id = ?)').run(t.id, t.id)
  }),
}
