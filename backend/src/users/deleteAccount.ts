import { eq, or } from 'drizzle-orm'
import { checkPassword } from '../auth/passwords.ts'
import { db } from '../db/client.ts'
import { aiGames, blocks, friendships, importedGames, messages, sessions, tournamentPlayers, tournaments, users } from '../db/schema.ts'
import { isPlaying, sockets, stopWaiting } from '../games/registry.ts'
import { conflict, forbidden } from '../http/errors.ts'
import { confirmAccountDeletion } from '../mail/confirmations.ts'
import { leave } from '../tournaments/registration.ts'
import { setAvatar } from './avatarFiles.ts'

const ACCOUNT_DELETED = 4001

async function tournamentsOf(userId: number) {
  return db
    .select({ tournament: tournaments })
    .from(tournamentPlayers)
    .innerJoin(tournaments, eq(tournaments.id, tournamentPlayers.tournamentId))
    .where(eq(tournamentPlayers.userId, userId))
}

// Personal data goes; the row stays, renamed, so the opponents keep their games and ratings.
export async function deleteAccount(userId: number, password: string) {
  const [user] = await db.select({ password: users.password, email: users.email, pseudo: users.pseudo }).from(users).where(eq(users.id, userId))
  if (!(await checkPassword(password, user.password))) throw forbidden('Mot de passe incorrect')
  if (isPlaying(userId)) throw conflict('Terminez votre partie avant de supprimer votre compte')
  const joined = await tournamentsOf(userId)
  if (joined.some(({ tournament }) => tournament.status === 'running')) throw conflict('Attendez la fin de votre tournoi pour supprimer votre compte')

  await setAvatar(userId, null)
  await db.transaction(async (tx) => {
    for (const { tournament } of joined) if (tournament.status === 'open') await leave(tx, tournament, userId)
    await tx.delete(friendships).where(or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId)))
    await tx.delete(blocks).where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId)))
    await tx.delete(messages).where(or(eq(messages.senderId, userId), eq(messages.recipientId, userId)))
    await tx.delete(aiGames).where(eq(aiGames.userId, userId))
    await tx.delete(importedGames).where(eq(importedGames.userId, userId))
    await tx.delete(sessions).where(eq(sessions.userId, userId))
    await tx
      .update(users)
      .set({
        pseudo: `Joueur supprimé #${userId}`,
        email: `deleted-${userId}@deleted.invalid`,
        password: '!',
        deletedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      })
      .where(eq(users.id, userId))
  })
  stopWaiting(userId)
  sockets.get(userId)?.close(ACCOUNT_DELETED, 'Compte supprimé')
  await confirmAccountDeletion(user.email, user.pseudo)
}
