import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { friendship } from '../friends/list.ts'
import { statusOf } from '../friends/presence.ts'
import { avatarUrl } from './avatarFiles.ts'
import { gameStats, lastGames, rewards } from './profile.ts'

// What any logged-in player may see of another one: no email.
export async function publicProfile(me: number, id: number) {
  const [user] = await db
    .select({ pseudo: users.pseudo, elo: users.elo, best: users.bestElo, avatar: users.avatar, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, id))
  const { best, avatar, createdAt, ...rest } = user
  const stats = await gameStats(id)
  return {
    ...rest,
    avatar: avatarUrl(avatar),
    since: createdAt.slice(0, 10),
    status: statusOf(id),
    friendship: id === me ? null : await friendship(me, id),
    stats: { ...stats, losses: stats.games - stats.wins - stats.draws, best },
    history: await lastGames(id),
    ...(await rewards(id)),
  }
}
