import { getPlayer, type Player } from '../users/players.ts'
import { isCadence, type CadenceId } from './cadences.ts'
import { newGame } from './game.ts'
import { active, isConnected, isPlaying, matchLobby, queue, send, stopWaiting, stopWatching } from './registry.ts'
import { sendSnapshot, snapshot } from './snapshot.ts'
import { tournamentHooks } from './tournamentHooks.ts'

function start(one: Player, two: Player, cadence: CadenceId, match?: number) {
  const game = newGame(one, two, cadence, match)
  active.set(game.players.w.id, game)
  active.set(game.players.b.id, game)
  sendSnapshot(game)
}

export async function seek(userId: number, cadence: unknown, match: unknown) {
  // Database reads come first: the pairing below has no await, so two players
  // asking at the same instant cannot both end up waiting.
  const me = await getPlayer(userId)
  const info = typeof match === 'number' ? await tournamentHooks.matchInfo?.(match) : undefined

  const current = active.get(userId)
  if (current) return send(userId, snapshot(current, userId))
  stopWaiting(userId)
  stopWatching(userId)

  if (match !== undefined) return seekMatch(me, match as number, info)
  if (isCadence(cadence)) seekAnyone(me, cadence)
}

function seekAnyone(me: Player, cadence: CadenceId) {
  const waiting = queue.get(cadence)
  if (!waiting) {
    queue.set(cadence, me)
    return send(me.id, { t: 'waiting' })
  }
  queue.delete(cadence)
  start(waiting, me, cadence)
}

function seekMatch(me: Player, match: number, info?: { players: [number, number]; cadence: string }) {
  if (!info || !info.players.includes(me.id) || !isCadence(info.cadence)) return send(me.id, { t: 'error', message: 'Match indisponible' })
  const waiting = matchLobby.get(match)
  if (!waiting || !isConnected(waiting.id) || isPlaying(waiting.id)) {
    matchLobby.set(match, me)
    return send(me.id, { t: 'waiting' })
  }
  matchLobby.delete(match)
  start(waiting, me, info.cadence, match)
}
