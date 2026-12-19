import { chat } from './chat.ts'
import { offerDraw } from './draw.ts'
import { finish } from './finish.ts'
import { other, sideOf } from './game.ts'
import { seek } from './matchmaking.ts'
import { move } from './move.ts'
import { active, send, stopWaiting, stopWatching } from './registry.ts'
import { watch } from './watch.ts'

type Message = Record<string, unknown>

export function handleMessage(userId: number, message: Message) {
  if (message.t === 'ping') return send(userId, { t: 'pong' })
  if (message.t === 'seek') return void seek(userId, message.cadence, message.match, message.challenge).catch(console.error)
  if (message.t === 'cancel') return stopWaiting(userId)
  if (message.t === 'watch') return watch(userId, message.game)
  if (message.t === 'unwatch') return stopWatching(userId)

  const game = active.get(userId)
  if (!game) return
  const side = sideOf(game, userId)
  if (message.t === 'move') return move(game, side, message)
  if (message.t === 'resign') return finish(game, other(side), 'resign')
  if (message.t === 'draw') return offerDraw(game, side)
  if (message.t === 'chat') return chat(game, side, message.text)
}
