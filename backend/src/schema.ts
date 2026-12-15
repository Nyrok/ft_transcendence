import { sql } from 'drizzle-orm'
import { bigint, check, index, integer, pgTable, primaryKey, serial, text, timestamp, unique, uniqueIndex } from 'drizzle-orm/pg-core'

// Database schema. Migrations in ../drizzle are generated from this file with `npm run db:generate`.

/** UTC time as "YYYY-MM-DD HH:MM:SS…", the format the frontend reads. */
const utcNow = (name: string) => timestamp(name, { mode: 'string' }).notNull().default(sql`(now() at time zone 'utc')`)

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    pseudo: text('pseudo').notNull(),
    email: text('email').notNull(),
    password: text('password').notNull(), // scrypt hash, "salt:key"
    elo: integer('elo').notNull().default(1200),
    bestElo: integer('best_elo').notNull().default(1200),
    avatar: text('avatar'), // file name in the uploads folder, null = default avatar
    createdAt: utcNow('created_at'),
  },
  // Pseudo and email are unique whatever the case.
  (t) => [uniqueIndex('users_pseudo').on(sql`lower(${t.pseudo})`), uniqueIndex('users_email').on(sql`lower(${t.email})`)],
)

export const sessions = pgTable('sessions', {
  token: text('token').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: bigint('expires_at', { mode: 'number' }).notNull(), // ms since epoch
})

export const games = pgTable(
  'games',
  {
    id: serial('id').primaryKey(),
    whiteId: integer('white_id')
      .notNull()
      .references(() => users.id),
    blackId: integer('black_id')
      .notNull()
      .references(() => users.id),
    cadence: text('cadence').notNull(),
    result: text('result', { enum: ['w', 'b', 'd'] }).notNull(),
    reason: text('reason').notNull(),
    moves: text('moves').notNull(), // SAN moves separated by spaces
    whiteDelta: integer('white_delta').notNull(),
    blackDelta: integer('black_delta').notNull(),
    endedAt: utcNow('ended_at'),
  },
  (t) => [index('games_white').on(t.whiteId), index('games_black').on(t.blackId), check('games_result', sql`${t.result} in ('w', 'b', 'd')`)],
)

/** One row per pair: the request, then the friendship once accepted. */
export const friendships = pgTable(
  'friendships',
  {
    requesterId: integer('requester_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    addresseeId: integer('addressee_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status', { enum: ['pending', 'accepted'] })
      .notNull()
      .default('pending'),
    createdAt: utcNow('created_at'),
  },
  (t) => [
    primaryKey({ columns: [t.requesterId, t.addresseeId] }),
    index('friendships_addressee').on(t.addresseeId),
    check('friendships_status', sql`${t.status} in ('pending', 'accepted')`),
    check('friendships_not_self', sql`${t.requesterId} <> ${t.addresseeId}`),
  ],
)

/** Single-elimination tournaments. One starts by itself when its last seat is taken. */
export const tournaments = pgTable(
  'tournaments',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    cadence: text('cadence').notNull(),
    size: integer('size').notNull(),
    status: text('status', { enum: ['open', 'running', 'done'] })
      .notNull()
      .default('open'),
    creatorId: integer('creator_id')
      .notNull()
      .references(() => users.id),
    winnerId: integer('winner_id').references(() => users.id),
    createdAt: utcNow('created_at'),
  },
  (t) => [check('tournaments_size', sql`${t.size} in (4, 8)`), check('tournaments_status', sql`${t.status} in ('open', 'running', 'done')`)],
)

export const tournamentPlayers = pgTable(
  'tournament_players',
  {
    tournamentId: integer('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.tournamentId, t.userId] })],
)

/**
 * Every match of the bracket exists from the start. Round 1 has its players, later
 * rounds get them as winners come through: slot n feeds slot n/2 of the next round.
 */
export const tournamentMatches = pgTable(
  'tournament_matches',
  {
    id: serial('id').primaryKey(),
    tournamentId: integer('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    round: integer('round').notNull(),
    slot: integer('slot').notNull(),
    aId: integer('a_id').references(() => users.id),
    bId: integer('b_id').references(() => users.id),
    winnerId: integer('winner_id').references(() => users.id),
    gameId: integer('game_id').references(() => games.id),
  },
  (t) => [unique('tournament_matches_place').on(t.tournamentId, t.round, t.slot)],
)
