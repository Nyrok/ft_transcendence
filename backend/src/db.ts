import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage } from 'node:http'

// TODO: raw SQL on the built-in SQLite. The ORM module (P1) replaces this file, same tables.
export const db = new DatabaseSync(process.env.DB_PATH ?? fileURLToPath(new URL('../data.db', import.meta.url)))

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY,
    pseudo     TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    email      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password   TEXT    NOT NULL,
    elo        INTEGER NOT NULL DEFAULT 1200,
    best_elo   INTEGER NOT NULL DEFAULT 1200,
    created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT    PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS games (
    id          INTEGER PRIMARY KEY,
    white_id    INTEGER NOT NULL REFERENCES users(id),
    black_id    INTEGER NOT NULL REFERENCES users(id),
    cadence     TEXT    NOT NULL,
    result      TEXT    NOT NULL CHECK (result IN ('w', 'b', 'd')),
    reason      TEXT    NOT NULL,
    moves       TEXT    NOT NULL,
    white_delta INTEGER NOT NULL,
    black_delta INTEGER NOT NULL,
    ended_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS games_white ON games(white_id);
  CREATE INDEX IF NOT EXISTS games_black ON games(black_id);

  -- One row per pair: the request, then the friendship once accepted.
  CREATE TABLE IF NOT EXISTS friendships (
    requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    addressee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status       TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
    created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (requester_id, addressee_id),
    CHECK (requester_id <> addressee_id)
  );
  CREATE INDEX IF NOT EXISTS friendships_addressee ON friendships(addressee_id);

  -- Single-elimination tournaments. It starts by itself when the last seat is taken.
  CREATE TABLE IF NOT EXISTS tournaments (
    id         INTEGER PRIMARY KEY,
    name       TEXT    NOT NULL,
    cadence    TEXT    NOT NULL,
    size       INTEGER NOT NULL CHECK (size IN (4, 8)),
    status     TEXT    NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'running', 'done')),
    creator_id INTEGER NOT NULL REFERENCES users(id),
    winner_id  INTEGER REFERENCES users(id),
    created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tournament_players (
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (tournament_id, user_id)
  );

  -- Every match of the bracket exists from the start. Round 1 has its players,
  -- later rounds get them as winners come through: slot n feeds slot n/2 of the next round.
  CREATE TABLE IF NOT EXISTS tournament_matches (
    id            INTEGER PRIMARY KEY,
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    round         INTEGER NOT NULL,
    slot          INTEGER NOT NULL,
    a_id          INTEGER REFERENCES users(id),
    b_id          INTEGER REFERENCES users(id),
    winner_id     INTEGER REFERENCES users(id),
    game_id       INTEGER REFERENCES games(id),
    UNIQUE (tournament_id, round, slot)
  );
`)

// Columns added after the first release: databases created before get them here.
if (!db.prepare(`SELECT 1 FROM pragma_table_info('users') WHERE name = 'avatar'`).get())
  db.exec('ALTER TABLE users ADD COLUMN avatar TEXT') // file name in the uploads folder, NULL = default avatar

export type Player = { id: number; pseudo: string; elo: number }

function scryptAsync(password: string, salt: Buffer) {
  return new Promise<Buffer>((ok, ko) => scrypt(password, salt, 64, (e, key) => (e ? ko(e) : ok(key))))
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await scryptAsync(password, salt)).toString('hex')}`
}

export async function checkPassword(password: string, stored: string) {
  const [salt, key] = stored.split(':')
  return timingSafeEqual(await scryptAsync(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'))
}

// Same rules as frontend/src/lib/auth.tsx.
export const rules = {
  pseudo: (v: unknown) => typeof v === 'string' && /^[A-Za-z0-9_]{3,20}$/.test(v),
  email: (v: unknown) => typeof v === 'string' && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
  password: (v: unknown) => typeof v === 'string' && v.length >= 8 && v.length <= 128 && /\d/.test(v),
}

export const SESSION_MS = 7 * 24 * 3600 * 1000

export function sessionToken(req: IncomingMessage) {
  return /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1]
}

/** User id -> time of their last authenticated request, for the online status of friends. */
export const lastSeen = new Map<number, number>()

export function sessionUser(req: IncomingMessage) {
  const token = sessionToken(req)
  if (!token) return undefined
  const user = db
    .prepare(
      `SELECT u.id, u.pseudo, u.elo FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`,
    )
    .get(token, Date.now()) as Player | undefined
  if (user) lastSeen.set(user.id, Date.now())
  return user
}

/** Public URL of an avatar file, or null for the default avatar (the initial). */
export const avatarUrl = (file: string | null) => (file ? `/api/avatars/${file}` : null)

export const getPlayer = (id: number) => db.prepare('SELECT id, pseudo, elo FROM users WHERE id = ?').get(id) as Player

/** Profile, stats and last games of a user, as sent to the frontend. */
export function profile(id: number) {
  const user = db.prepare('SELECT id, pseudo, email, elo, best_elo AS best, avatar FROM users WHERE id = ?').get(id) as
    | { id: number; pseudo: string; email: string; elo: number; best: number; avatar: string | null }
    | undefined
  if (!user) return null
  const s = db
    .prepare(
      `SELECT COUNT(*) AS games,
              COALESCE(SUM(result = 'd'), 0) AS draws,
              COALESCE(SUM((result = 'w' AND white_id = $id) OR (result = 'b' AND black_id = $id)), 0) AS wins
       FROM games WHERE $id IN (white_id, black_id)`,
    )
    .get({ $id: id }) as { games: number; draws: number; wins: number }
  const history = db
    .prepare(
      `SELECT g.id, o.pseudo AS opponent, g.cadence, g.reason, g.ended_at AS date,
              CASE WHEN g.result = 'd' THEN 'draw'
                   WHEN (g.result = 'w') = (g.white_id = $id) THEN 'win' ELSE 'loss' END AS result,
              CASE WHEN g.white_id = $id THEN g.white_delta ELSE g.black_delta END AS delta
       FROM games g JOIN users o ON o.id = CASE WHEN g.white_id = $id THEN g.black_id ELSE g.white_id END
       WHERE $id IN (g.white_id, g.black_id) ORDER BY g.id DESC LIMIT 10`,
    )
    .all({ $id: id })
  const { best, avatar, ...rest } = user
  return { ...rest, avatar: avatarUrl(avatar), stats: { ...s, losses: s.games - s.wins - s.draws, best }, history }
}
