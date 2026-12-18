import { getPlayer, type Player } from '../users/players.ts'
import { isCadence, type CadenceId } from './cadences.ts'
import { newGame } from './game.ts'
import { challengeHooks } from './challengeHooks.ts'
import { active, isConnected, isPlaying, lobby, queue, send, stopWaiting, stopWatching } from './registry.ts'
import { sendSnapshot, snapshot } from './snapshot.ts'
import { tournamentHooks } from './tournamentHooks.ts'

type Pairing = { players: [number, number]; cadence: string }

function start(one: Player, two: Player, cadence: CadenceId, match?: number) {
  const game = newGame(one, two, cadence, match)
  active.set(game.players.w.id, game)
  active.set(game.players.b.id, game)
  sendSnapshot(game)
}

export async function seek(userId: number, cadence: unknown, match: unknown, challenge: unknown) {
  // Database reads come first: the pairing below has no await, so two players
  // asking at the same instant cannot both end up waiting.
  const me = await getPlayer(userId)
  const matchInfo = typeof match === 'number' ? await tournamentHooks.matchInfo?.(match) : undefined
  const challengeInfo = typeof challenge === 'number' ? await challengeHooks.info?.(challenge) : undefined

  const current = active.get(userId)
  if (current) return send(userId, snapshot(current, userId))
  stopWaiting(userId)
  stopWatching(userId)

  if (match !== undefined) return seekKnown(me, `match:${match}`, matchInfo, (cadence, opponent) => start(opponent, me, cadence, match as number))
  if (challenge !== undefined)
    return seekKnown(me, `challenge:${challenge}`, challengeInfo, (cadence, opponent) => {
      start(opponent, me, cadence)
      challengeHooks.started?.(challenge as number).catch(console.error)
    })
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

// The game starts once both of its players have asked for it.
function seekKnown(me: Player, key: string, pairing: Pairing | undefined, begin: (cadence: CadenceId, opponent: Player) => void) {
  if (!pairing || !pairing.players.includes(me.id) || !isCadence(pairing.cadence)) return send(me.id, { t: 'error', message: 'Match indisponible' })
  const waiting = lobby.get(key)
  if (!waiting || waiting.id === me.id || !isConnected(waiting.id) || isPlaying(waiting.id)) {
    lobby.set(key, me)
    return send(me.id, { t: 'waiting' })
  }
  lobby.delete(key)
  begin(pairing.cadence, waiting)
}
