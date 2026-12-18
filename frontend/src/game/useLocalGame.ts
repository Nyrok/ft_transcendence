import { useEffect, useReducer, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { useCoachMove } from '../ai/useCoachMove'
import { useAuth } from '../auth/AuthProvider'
import { coach } from '../coach/coach'
import { saveAiGame } from '../data/services/dataService'
import type { Cadence } from './cadences'
import { reasonLabel } from './labels'
import { liveGame } from './liveGame'
import { endByRules, lost, won } from './localEnd'
import type { ChatLine, End, PlayerMove, Session } from './session'
import { useBrowserOnline } from './useBrowserOnline'
import { useLocalClock } from './useLocalClock'
import { usePing } from './usePing'

const ME = 'w'
const REPLAY_DELAY_MS = 2500
const nothing = () => {}

// A game that runs in the browser: against the coach, or the replayed demo game.
export function useLocalGame(mode: 'ia' | 'direct', cadence: Cadence): Session {
  const { user } = useAuth()
  const watching = mode === 'direct'
  const game = useRef(new Chess()).current
  const [moveCount, moved] = useReducer((n: number) => n + 1, 0)
  const [end, setEnd] = useState<End | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [chat, setChat] = useState<ChatLine[]>(watching ? liveGame.chat : [])
  const { clock, addIncrement, flagged } = useLocalClock(game, cadence, !end && moveCount > 0)
  const connected = useBrowserOnline()
  const { ping } = usePing(connected, (received) => void fetch('/api/me', { cache: 'no-store' }).then(received, nothing))

  function play(move: PlayerMove | string) {
    const side = game.turn()
    game.move(move)
    addIncrement(side)
    moved()
    setEnd(endByRules(game, watching ? null : ME))
  }

  const coachToMove = !watching && !end && game.turn() !== ME
  useCoachMove(coachToMove ? game.history() : null, play)

  useEffect(() => {
    const next = watching && !end ? liveGame.moves[moveCount] : undefined
    if (!next) return
    const timer = setTimeout(() => play(next), REPLAY_DELAY_MS)
    return () => clearTimeout(timer)
  }, [moveCount, end])

  useEffect(() => {
    if (flagged && !end && !watching) setEnd(flagged === ME ? lost(reasonLabel.time, flagged) : won(reasonLabel.time, flagged))
  }, [flagged])

  // A finished game against the coach goes to the player's statistics; a guest has none.
  useEffect(() => {
    if (!end || watching || !user || moveCount === 0) return
    saveAiGame({ cadence: cadence.id, color: ME, moves: game.history().join(' '), flagged: end.flagged }).catch(() => setSaveFailed(true))
  }, [end])

  return {
    mode,
    cadence,
    match: null,
    exit: '/jouer',
    game,
    me: ME,
    clock,
    end,
    saveFailed,
    opponent: watching ? liveGame.black : { name: coach.name, elo: null, avatar: coach.avatar },
    player: watching ? liveGame.white : user ? { name: user.pseudo, elo: user.elo, avatar: user.avatar } : { name: 'Invité', elo: null },
    searching: false,
    opponentOnline: true,
    drawOffer: null,
    chat,
    connected,
    ping,
    play,
    resign: () => setEnd(lost(reasonLabel.resign)),
    offerDraw: nothing,
    acceptDraw: nothing,
    declineDraw: nothing,
    sendChat: (text) => setChat((lines) => [...lines, { from: 'Vous', text, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }]),
    cancelSearch: nothing,
  }
}
