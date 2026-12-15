import { WebSocketServer, type WebSocket } from 'ws'
import { Chess, type Square } from 'chess.js'
import type { Server } from 'node:http'
import { eq, sql } from 'drizzle-orm'
import { db, getPlayer, sessionUser, type Player, type Tx } from './db.ts'
import { games, users } from './schema.ts'

/** Base time in seconds and increment in seconds. Same ids as frontend/src/lib/data.ts. */
const CADENCES = { bullet: [60, 0], blitz: [180, 2], rapide: [600, 0] } as const
type CadenceId = keyof typeof CADENCES
type Side = 'w' | 'b'
type Result = Side | 'd'

type Game = {
  cadence: CadenceId
  chess: Chess
  players: Record<Side, Player>
  clock: Record<Side, number> // ms left, as of `since`
  since: number
  timer?: NodeJS.Timeout
  drawOffer?: Side
  chat: { from: string; text: string; time: string }[]
  /** Tournament match this game decides, if any. */
  match?: number
}

const sockets = new Map<number, WebSocket>() // user id -> latest socket
const queue = new Map<CadenceId, Player>() // TODO: one waiting player per cadence, no rating range
const active = new Map<number, Game>() // user id -> game in progress
const ready = new Map<number, Player>() // tournament match id -> player waiting for the other one

/**
 * Tournament hooks, set by tournaments.ts (which imports this file, not the other way round).
 * `info` says who plays a match and how; `ended` reports a decisive game.
 */
export const matches: {
  info?: (match: number) => Promise<{ players: [number, number]; cadence: string } | undefined>
  /** Runs inside the transaction that records the game. */
  ended?: (tx: Tx, match: number, winner: number, game: number) => Promise<void>
} = {}

/** Live status of a user as seen by the game server. */
export function presence(id: number): 'playing' | 'online' | 'offline' {
  if (active.has(id)) return 'playing'
  return sockets.has(id) ? 'online' : 'offline'
}

const other = (s: Side): Side => (s === 'w' ? 'b' : 'w')
const sideOf = (g: Game, id: number): Side => (g.players.w.id === id ? 'w' : 'b')

function send(id: number, msg: object) {
  const s = sockets.get(id)
  if (s && s.readyState === s.OPEN) s.send(JSON.stringify(msg))
}
const broadcast = (g: Game, msg: object) => [g.players.w.id, g.players.b.id].forEach((id) => send(id, msg))

// The clock of the side to move runs from its first move on.
const running = (g: Game) => g.chess.history().length > 0

function liveClock(g: Game) {
  const c = { ...g.clock }
  if (running(g)) c[g.chess.turn()] = Math.max(0, c[g.chess.turn()] - (Date.now() - g.since))
  return c
}

function state(g: Game, id: number) {
  const color = sideOf(g, id)
  return {
    t: 'game',
    color,
    cadence: g.cadence,
    white: g.players.w,
    black: g.players.b,
    moves: g.chess.history(),
    clock: liveClock(g),
    chat: g.chat,
    drawOffer: g.drawOffer === other(color),
    opponentOnline: sockets.has(g.players[other(color)].id),
  }
}

export function eloDelta(white: number, black: number, result: Result) {
  const expected = 1 / (1 + 10 ** ((black - white) / 400))
  const score = result === 'w' ? 1 : result === 'd' ? 0.5 : 0
  return Math.round(32 * (score - expected))
}

/** Ends the game: result, ELO and tournament progress are saved together, then both players are told. */
function finish(g: Game, result: Result, reason: string) {
  const { w, b } = g.players
  if (active.get(w.id) !== g) return // already over
  clearTimeout(g.timer)
  active.delete(w.id)
  active.delete(b.id)
  record(g, result, reason).catch(console.error)
}

async function record(g: Game, result: Result, reason: string) {
  const { w, b } = g.players
  const elo = await db.transaction(async (tx) => {
    const [white, black] = [await getPlayer(w.id, tx), await getPlayer(b.id, tx)]
    const delta = eloDelta(white.elo, black.elo, result)
    const [game] = await tx
      .insert(games)
      .values({ whiteId: w.id, blackId: b.id, cadence: g.cadence, result, reason, moves: g.chess.history().join(' '), whiteDelta: delta, blackDelta: -delta })
      .returning({ id: games.id })
    for (const [id, d] of [[w.id, delta], [b.id, -delta]])
      await tx.update(users).set({ elo: sql`${users.elo} + ${d}`, bestElo: sql`GREATEST(${users.bestElo}, ${users.elo} + ${d})` }).where(eq(users.id, id))
    // A drawn tournament game decides nothing: the match stays open and is played again.
    if (g.match !== undefined && result !== 'd') await matches.ended?.(tx, g.match, g.players[result].id, game.id)
    return { w: { delta, now: white.elo + delta }, b: { delta: -delta, now: black.elo - delta } }
  })

  for (const side of ['w', 'b'] as const)
    send(g.players[side].id, {
      t: 'end',
      result: result === 'd' ? 'draw' : result === side ? 'win' : 'loss',
      reason,
      delta: elo[side].delta,
      elo: elo[side].now,
    })
}

function armFlag(g: Game) {
  clearTimeout(g.timer)
  if (!running(g)) return
  const side = g.chess.turn()
  // TODO: flag always loses, even against a lone king (FIDE says draw there).
  g.timer = setTimeout(() => finish(g, other(side), 'time'), g.clock[side])
}

/** Stops waiting, for a random opponent or for a tournament match. */
function unqueue(id: number) {
  for (const [c, p] of queue) if (p.id === id) queue.delete(c)
  for (const [m, p] of ready) if (p.id === id) ready.delete(m)
}

function start(one: Player, two: Player, cadence: CadenceId, match?: number) {
  const [w, b] = Math.random() < 0.5 ? [one, two] : [two, one]
  const ms = CADENCES[cadence][0] * 1000
  const g: Game = { cadence, chess: new Chess(), players: { w, b }, clock: { w: ms, b: ms }, since: Date.now(), chat: [], match }
  active.set(w.id, g)
  active.set(b.id, g)
  broadcastState(g)
}

async function seek(id: number, cadence: unknown, match: unknown) {
  // Everything read from the database comes first. The pairing below has no await in it,
  // so two players asking at the same instant cannot both end up waiting.
  const me = await getPlayer(id)
  const info = typeof match === 'number' ? await matches.info?.(match) : undefined

  const current = active.get(id)
  if (current) return send(id, state(current, id))
  unqueue(id)

  // Tournament match: the game starts when both of its players have asked for it.
  if (match !== undefined) {
    if (!info || !info.players.includes(id) || !(info.cadence in CADENCES)) return send(id, { t: 'error', message: 'Match indisponible' })
    const waiting = ready.get(match as number)
    if (!waiting || !sockets.has(waiting.id) || active.has(waiting.id)) {
      ready.set(match as number, me)
      return send(id, { t: 'waiting' })
    }
    ready.delete(match as number)
    return start(waiting, me, info.cadence as CadenceId, match as number)
  }

  if (typeof cadence !== 'string' || !(cadence in CADENCES)) return
  const waiting = queue.get(cadence as CadenceId)
  if (!waiting) {
    queue.set(cadence as CadenceId, me)
    return send(id, { t: 'waiting' })
  }
  queue.delete(cadence as CadenceId)
  start(waiting, me, cadence as CadenceId)
}

const broadcastState = (g: Game) => [g.players.w.id, g.players.b.id].forEach((id) => send(id, state(g, id)))

function move(g: Game, side: Side, m: { from?: unknown; to?: unknown; promotion?: unknown }) {
  if (g.chess.turn() !== side) return
  const now = Date.now()
  if (running(g) && now - g.since >= g.clock[side]) return finish(g, other(side), 'time')
  try {
    g.chess.move({ from: m.from as Square, to: m.to as Square, promotion: typeof m.promotion === 'string' ? m.promotion : undefined })
  } catch {
    return send(g.players[side].id, { t: 'error', message: 'Coup illégal' })
  }
  if (g.chess.history().length > 1) g.clock[side] -= now - g.since
  g.clock[side] += CADENCES[g.cadence][1] * 1000
  g.since = now
  g.drawOffer = undefined
  broadcast(g, { t: 'move', san: g.chess.history().at(-1), clock: { ...g.clock } })

  const c = g.chess
  if (c.isCheckmate()) return finish(g, side, 'checkmate')
  if (c.isStalemate()) return finish(g, 'd', 'stalemate')
  if (c.isThreefoldRepetition()) return finish(g, 'd', 'repetition')
  if (c.isInsufficientMaterial()) return finish(g, 'd', 'material')
  if (c.isDraw()) return finish(g, 'd', 'fifty')
  armFlag(g)
}

function handle(id: number, m: Record<string, unknown>) {
  if (m.t === 'ping') return send(id, { t: 'pong' }) // round trip measured by the client
  if (m.t === 'seek') return void seek(id, m.cadence, m.match).catch(console.error)
  if (m.t === 'cancel') return unqueue(id)
  const g = active.get(id)
  if (!g) return
  const side = sideOf(g, id)
  const opponent = g.players[other(side)].id
  switch (m.t) {
    case 'move':
      return move(g, side, m)
    case 'resign':
      return finish(g, other(side), 'resign')
    case 'draw':
      if (g.drawOffer === other(side)) return finish(g, 'd', 'agreement')
      if (g.drawOffer === side) return
      g.drawOffer = side
      return send(opponent, { t: 'draw' })
    case 'chat': {
      const text = typeof m.text === 'string' ? m.text.trim().slice(0, 300) : ''
      if (!text) return
      const msg = { from: g.players[side].pseudo, text, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }
      g.chat.push(msg)
      return broadcast(g, { t: 'chat', ...msg })
    }
  }
}

function connect(ws: WebSocket, user: Player) {
  sockets.get(user.id)?.close(4000, 'Session ouverte ailleurs')
  sockets.set(user.id, ws)
  const g = active.get(user.id)
  if (g) {
    send(user.id, state(g, user.id))
    send(g.players[other(sideOf(g, user.id))].id, { t: 'presence', online: true })
  }

  ws.on('message', (data) => {
    try {
      const m = JSON.parse(String(data))
      if (m && typeof m === 'object') handle(user.id, m)
    } catch (e) {
      if (!(e instanceof SyntaxError)) console.error(e)
    }
  })

  // Disconnect does not end the game: the clock keeps running and the player can come back.
  ws.on('close', () => {
    if (sockets.get(user.id) !== ws) return
    sockets.delete(user.id)
    unqueue(user.id)
    const g = active.get(user.id)
    if (g) send(g.players[other(sideOf(g, user.id))].id, { t: 'presence', online: false })
  })
}

export function attachGames(server: Server) {
  const wss = new WebSocketServer({ noServer: true })
  server.on('upgrade', async (req, socket, head) => {
    const origin = req.headers.origin
    const sameOrigin = !origin || (URL.canParse(origin) && new URL(origin).host === req.headers.host)
    const user = req.url === '/ws' && sameOrigin ? await sessionUser(req).catch(() => undefined) : undefined
    if (!user) {
      socket.end('HTTP/1.1 401 Unauthorized\r\n\r\n')
      return
    }
    wss.handleUpgrade(req, socket, head, (ws) => connect(ws, user))
  })
}
