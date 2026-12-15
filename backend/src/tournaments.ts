import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { avatarUrl, db, sessionUser, type Tx } from './db.ts'
import { matches } from './games.ts'
import { json, readBody, type Route } from './http.ts'
import { tournamentMatches, tournamentPlayers, tournaments, users } from './schema.ts'

// Single-elimination tournaments of 4 or 8 players.
// A tournament fills up, starts by itself, and each match is an ordinary rated game
// started by the game server once both players ask for it (see `matches` in games.ts).

const CADENCES = ['bullet', 'blitz', 'rapide']
const SIZES = [4, 8]

type Tournament = typeof tournaments.$inferSelect

/** `lock` holds the row until the transaction ends, so two players cannot take the last seat together. */
async function find(tx: Tx, id: unknown, lock = false): Promise<Tournament | undefined> {
  if (typeof id !== 'number' || !Number.isInteger(id)) return undefined
  const query = tx.select().from(tournaments).where(eq(tournaments.id, id))
  return (await (lock ? query.for('update') : query))[0]
}

/** Draws the bracket: random pairings for round 1, empty matches for the rounds after. */
async function start(tx: Tx, t: Tournament) {
  const ids = (await tx.select({ id: tournamentPlayers.userId }).from(tournamentPlayers).where(eq(tournamentPlayers.tournamentId, t.id))).map((r) => r.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  const rows = []
  for (let round = 1, count = t.size / 2; count >= 1; round++, count /= 2)
    for (let slot = 0; slot < count; slot++)
      rows.push({ tournamentId: t.id, round, slot, aId: round === 1 ? ids[2 * slot] : null, bId: round === 1 ? ids[2 * slot + 1] : null })
  await tx.insert(tournamentMatches).values(rows)
  await tx.update(tournaments).set({ status: 'running' }).where(eq(tournaments.id, t.id))
}

// The game server asks who plays a match, and reports its winner inside the transaction that records the game.
matches.info = async (id) => {
  const [m] = await db
    .select({ a: tournamentMatches.aId, b: tournamentMatches.bId, cadence: tournaments.cadence })
    .from(tournamentMatches)
    .innerJoin(tournaments, eq(tournaments.id, tournamentMatches.tournamentId))
    .where(and(eq(tournamentMatches.id, id), isNull(tournamentMatches.winnerId), isNotNull(tournamentMatches.aId), isNotNull(tournamentMatches.bId)))
  return m && { players: [m.a!, m.b!], cadence: m.cadence }
}

matches.ended = async (tx, id, winner, game) => {
  const [m] = await tx
    .update(tournamentMatches)
    .set({ winnerId: winner, gameId: game })
    .where(and(eq(tournamentMatches.id, id), isNull(tournamentMatches.winnerId)))
    .returning()
  if (!m) return
  // The winner takes seat a or b of the next round, depending on which half of the pair it comes from.
  const next = await tx
    .update(tournamentMatches)
    .set(m.slot % 2 === 0 ? { aId: winner } : { bId: winner })
    .where(and(eq(tournamentMatches.tournamentId, m.tournamentId), eq(tournamentMatches.round, m.round + 1), eq(tournamentMatches.slot, m.slot >> 1)))
    .returning({ id: tournamentMatches.id })
  if (!next.length) await tx.update(tournaments).set({ status: 'done', winnerId: winner }).where(eq(tournaments.id, m.tournamentId))
}

async function list(me: number) {
  const { rows } = await db.execute(sql`
    SELECT t.id, t.name, t.cadence, t.size, t.status, w.pseudo AS winner,
           (SELECT COUNT(*) FROM tournament_players p WHERE p.tournament_id = t.id)::int AS players,
           EXISTS (SELECT 1 FROM tournament_players p WHERE p.tournament_id = t.id AND p.user_id = ${me}) AS joined
    FROM tournaments t LEFT JOIN users w ON w.id = t.winner_id
    ORDER BY CASE t.status WHEN 'running' THEN 0 WHEN 'open' THEN 1 ELSE 2 END, t.id DESC LIMIT 50`)
  return rows
}

/** One tournament with its players and its bracket, as sent to the frontend. */
async function detail(t: Tournament, me: number) {
  const players = await db
    .select({ id: users.id, pseudo: users.pseudo, elo: users.elo, avatar: users.avatar })
    .from(tournamentPlayers)
    .innerJoin(users, eq(users.id, tournamentPlayers.userId))
    .where(eq(tournamentPlayers.tournamentId, t.id))
    .orderBy(sql`${users.elo} DESC`, users.pseudo)
  const name = (id: number | null) => players.find((p) => p.id === id)?.pseudo ?? null
  const bracket = await db.select().from(tournamentMatches).where(eq(tournamentMatches.tournamentId, t.id)).orderBy(tournamentMatches.round, tournamentMatches.slot)
  const [creator] = await db.select({ pseudo: users.pseudo }).from(users).where(eq(users.id, t.creatorId))
  return {
    id: t.id,
    name: t.name,
    cadence: t.cadence,
    size: t.size,
    status: t.status,
    creator: creator.pseudo,
    winner: name(t.winnerId),
    joined: players.some((p) => p.id === me),
    players: players.map((p) => ({ pseudo: p.pseudo, elo: p.elo, avatar: avatarUrl(p.avatar) })),
    matches: bracket.map((m) => ({
      id: m.id,
      round: m.round,
      slot: m.slot,
      a: name(m.aId),
      b: name(m.bId),
      winner: name(m.winnerId),
      // The viewer's own match that can be played now.
      mine: m.winnerId === null && m.aId !== null && m.bId !== null && (m.aId === me || m.bId === me),
    })),
  }
}

async function join(tx: Tx, t: Tournament, user: number) {
  await tx.insert(tournamentPlayers).values({ tournamentId: t.id, userId: user }).onConflictDoNothing()
  const [{ n }] = await tx.select({ n: sql<number>`COUNT(*)::int` }).from(tournamentPlayers).where(eq(tournamentPlayers.tournamentId, t.id))
  if (n === t.size) await start(tx, t)
}

async function leave(tx: Tx, t: Tournament, user: number) {
  await tx.delete(tournamentPlayers).where(and(eq(tournamentPlayers.tournamentId, t.id), eq(tournamentPlayers.userId, user)))
  // An empty tournament is removed.
  await tx.delete(tournaments).where(and(eq(tournaments.id, t.id), sql`NOT EXISTS (SELECT 1 FROM tournament_players p WHERE p.tournament_id = ${t.id})`))
}

/** Runs a write on the open tournament named by `id` in the body, with its row locked. */
const onOpen =
  (action: (tx: Tx, t: Tournament, me: number) => Promise<void>): Route =>
  async (req, res) => {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const id = (await readBody(req))?.id
    const outcome = await db.transaction(async (tx) => {
      const t = await find(tx, id, true)
      if (!t) return 404
      if (t.status !== 'open') return 409
      await action(tx, t, me.id)
    })
    if (outcome === 404) return json(res, 404, { error: 'Tournoi introuvable' })
    if (outcome === 409) return json(res, 409, { error: 'Les inscriptions sont closes' })
    const after = await find(db, id)
    json(res, 200, after ? await detail(after, me.id) : null)
  }

export const tournamentRoutes: Record<string, Route> = {
  async 'GET /api/tournaments'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    json(res, 200, await list(me.id))
  },

  async 'GET /api/tournaments/detail'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const t = await find(db, Number(new URL(req.url ?? '/', 'http://x').searchParams.get('id')))
    if (!t) return json(res, 404, { error: 'Tournoi introuvable' })
    json(res, 200, await detail(t, me.id))
  },

  async 'POST /api/tournaments'(req, res) {
    const me = await sessionUser(req)
    if (!me) return json(res, 401, { error: 'Connexion requise' })
    const b = await readBody(req)
    const name = typeof b?.name === 'string' ? b.name.trim() : ''
    if (name.length < 3 || name.length > 40) return json(res, 400, { error: 'Nom du tournoi : 3 à 40 caractères' })
    if (!CADENCES.includes(b?.cadence as string)) return json(res, 400, { error: 'Cadence inconnue' })
    if (!SIZES.includes(b?.size as number)) return json(res, 400, { error: 'Un tournoi compte 4 ou 8 joueurs' })
    const t = await db.transaction(async (tx) => {
      const [t] = await tx
        .insert(tournaments)
        .values({ name, cadence: b!.cadence as string, size: b!.size as number, creatorId: me.id })
        .returning()
      await join(tx, t, me.id)
      return t
    })
    json(res, 200, await detail(t, me.id))
  },

  'POST /api/tournaments/join': onOpen(join),
  // Leaving is only possible before the start.
  'POST /api/tournaments/leave': onOpen(leave),
}
