import { useEffect, useReducer, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { useCoachMove } from '../ai/useCoachMove'
import { useAuth } from '../auth/AuthProvider'
import { coach } from '../coach/coach'
import { saveAiGame } from '../data/services/dataService'
import type { Cadence } from './cadences'
import { reasonLabel } from './labels'
import { endByRules, lost, won } from './localEnd'
import type { End, PlayerMove, Session } from './session'
import { useBrowserOnline } from './useBrowserOnline'
import { useClock } from './useClock'
import { usePing } from './usePing'

const ME = 'w'
const nothing = () => {}

// A game against the coach. It runs in the browser: the server only stores the result.
export function useCoachGame(cadence: Cadence): Session {
  const { user } = useAuth()
  const game = useRef(new Chess()).current
  const [moveCount, moved] = useReducer((n: number) => n + 1, 0)
  const [end, setEnd] = useState<End | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [clock, setClock] = useClock(game, cadence.minutes * 60, !end && moveCount > 0)
  const connected = useBrowserOnline()
  const { ping } = usePing(connected, (received) => void fetch('/api/me', { cache: 'no-store' }).then(received, nothing))
  const flagged = clock.w === 0 ? 'w' : clock.b === 0 ? 'b' : null

  function play(move: PlayerMove | string) {
    const side = game.turn()
    game.move(move)
    if (cadence.increment) setClock((c) => ({ ...c, [side]: c[side] + cadence.increment }))
    moved()
    setEnd(endByRules(game, ME))
  }

  useCoachMove(!end && game.turn() !== ME ? game.history() : null, play)

  useEffect(() => {
    if (flagged && !end) setEnd(flagged === ME ? lost(reasonLabel.time, flagged) : won(reasonLabel.time, flagged))
  }, [flagged])

  // A guest has no statistics to add the game to.
  useEffect(() => {
    if (!end || !user || moveCount === 0) return
    saveAiGame({ cadence: cadence.id, color: ME, moves: game.history().join(' '), flagged: end.flagged }).catch(() => setSaveFailed(true))
  }, [end])

  return {
    mode: 'ia',
    cadence,
    match: null,
    exit: '/jouer',
    game,
    me: ME,
    clock,
    end,
    saveFailed,
    opponent: { name: coach.name, elo: null, avatar: coach.avatar },
    player: user ? { name: user.pseudo, elo: user.elo, avatar: user.avatar } : { name: 'Invité', elo: null },
    searching: false,
    opponentOnline: true,
    drawOffer: null,
    chat: [],
    connected,
    ping,
    play,
    resign: () => setEnd(lost(reasonLabel.resign)),
    burn: () => setEnd(lost(reasonLabel.laser)),
    offerDraw: nothing,
    acceptDraw: nothing,
    declineDraw: nothing,
    sendChat: nothing,
    cancelSearch: nothing,
  }
}
