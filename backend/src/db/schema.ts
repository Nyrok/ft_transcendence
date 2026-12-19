import { sql } from 'drizzle-orm'
import { bigint, boolean, check, index, integer, pgTable, primaryKey, serial, text, timestamp, unique, uniqueIndex } from 'drizzle-orm/pg-core'

const utcNow = (name: string) => timestamp(name, { mode: 'string' }).notNull().default(sql`(now() at time zone 'utc')`)

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    pseudo: text('pseudo').notNull(),
    email: text('email').notNull(),
    password: text('password').notNull(),
    elo: integer('elo').notNull().default(1200),
    bestElo: integer('best_elo').notNull().default(1200),
    avatar: text('avatar'),
    createdAt: utcNow('created_at'),
    // Set when the account is deleted: the row stays for the opponents' game history.
    deletedAt: timestamp('deleted_at', { mode: 'string' }),
  },
  (t) => [uniqueIndex('users_pseudo').on(sql`lower(${t.pseudo})`), uniqueIndex('users_email').on(sql`lower(${t.email})`)],
)

export const sessions = pgTable('sessions', {
  token: text('token').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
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
    moves: text('moves').notNull(),
    whiteDelta: integer('white_delta').notNull(),
    blackDelta: integer('black_delta').notNull(),
    endedAt: utcNow('ended_at'),
  },
  (t) => [index('games_white').on(t.whiteId), index('games_black').on(t.blackId), check('games_result', sql`${t.result} in ('w', 'b', 'd')`)],
)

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

// Slot n of a round feeds slot n/2 of the next one.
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

// Direct messages between two players, outside any game.
export const messages = pgTable(
  'messages',
  {
    id: serial('id').primaryKey(),
    senderId: integer('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recipientId: integer('recipient_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    // 'invite' carries a cadence in `data`, 'notice' an optional link.
    kind: text('kind', { enum: ['text', 'invite', 'notice'] })
      .notNull()
      .default('text'),
    data: text('data'),
    read: boolean('read').notNull().default(false),
    sentAt: utcNow('sent_at'),
  },
  (t) => [
    index('messages_sender_recipient').on(t.senderId, t.recipientId),
    index('messages_recipient_sender').on(t.recipientId, t.senderId),
    check('messages_not_self', sql`${t.senderId} <> ${t.recipientId}`),
  ],
)

export const blocks = pgTable(
  'blocks',
  {
    blockerId: integer('blocker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    blockedId: integer('blocked_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })],
)

// Finished games against the computer: personal statistics only, they never change the ELO.
export const aiGames = pgTable(
  'ai_games',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    color: text('color', { enum: ['w', 'b'] }).notNull(),
    cadence: text('cadence').notNull(),
    result: text('result', { enum: ['win', 'loss', 'draw'] }).notNull(),
    reason: text('reason').notNull(),
    moves: text('moves').notNull(),
    endedAt: utcNow('ended_at'),
  },
  (t) => [
    index('ai_games_user').on(t.userId),
    check('ai_games_color', sql`${t.color} in ('w', 'b')`),
    check('ai_games_result', sql`${t.result} in ('win', 'loss', 'draw')`),
  ],
)

// Games imported or managed by a player for analytics, export/import, and bulk operations.
export const importedGames = pgTable(
  'imported_games',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    opponent: text('opponent').notNull(),
    color: text('color', { enum: ['w', 'b'] }).notNull(),
    cadence: text('cadence').notNull(),
    result: text('result', { enum: ['win', 'loss', 'draw'] }).notNull(),
    reason: text('reason').notNull(),
    moves: text('moves').notNull().default(''),
    delta: integer('delta').notNull().default(0),
    tags: text('tags').notNull().default(''),
    playedAt: utcNow('played_at'),
    createdAt: utcNow('created_at'),
  },
  (t) => [
    index('imported_games_user').on(t.userId),
    index('imported_games_played_at').on(t.playedAt),
    check('imported_games_color', sql`${t.color} in ('w', 'b')`),
    check('imported_games_result', sql`${t.result} in ('win', 'loss', 'draw')`),
  ],
)
