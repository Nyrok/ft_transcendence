import { useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Chess, type Color } from 'chess.js'
import { findCadence, type Cadence } from './cadences'
import { reasonLabel } from './labels'
import { sideName, type ChatLine, type End, type SeatInfo, type Session } from './session'
import { useClock } from './useClock'
import { useGameSocket } from './useGameSocket'
import { toSeconds } from './useOnlineGame'
import { usePing } from './usePing'

type ServerPlayer = { pseudo: string; elo: number }

const EXIT = '/jouer'
const nothing = () => {}
const seat = (player?: ServerPlayer): SeatInfo => (player ? { name: player.pseudo, elo: player.elo, avatar: null } : { name: '…', elo: null })

// Someone else's game, followed live from White's side. Nothing can be played.
export function useWatchedGame(gameId: number): Session {
  const navigate = useNavigate()
  const game = useRef(new Chess()).current
  const [moveCount, moved] = useReducer((n: number) => n + 1, 0)
  const [cadence, setCadence] = useState<Cadence>(findCadence(null))
  const [players, setPlayers] = useState<Record<Color, ServerPlayer> | null>(null)
  const [end, setEnd] = useState<End | null>(null)
  const [chat, setChat] = useState<ChatLine[]>([])
  const [clock, setClock] = useClock(game, cadence.minutes * 60, !end && moveCount > 0 && game.history().length > 0)

  const { connected, send } = useGameSocket(() => !end && send({ t: 'watch', game: gameId }), {
    game(m) {
      game.reset()
      m.moves.forEach((san: string) => game.move(san))
      setCadence(findCadence(m.cadence))
      setPlayers({ w: m.white, b: m.black })
      setClock(toSeconds(m.clock))
      setChat(m.chat)
      moved()
    },
    move(m) {
      game.move(m.san)
      setClock(toSeconds(m.clock))
      moved()
    },
    // The game is over or does not exist.
    error: () => navigate(EXIT, { replace: true }),
    pong: () => pong(),
    chat: (m) => setChat((lines) => [...lines, m]),
    end: (m) =>
      setEnd({
        result: null,
        title: m.winner === 'd' ? 'Nulle' : `Victoire des ${sideName(m.winner)}`,
        text: reasonLabel[m.reason] ?? m.reason,
        flagged: m.reason === 'time' ? game.turn() : undefined,
      }),
  })
  const { ping, received: pong } = usePing(connected, () => send({ t: 'ping' }))

  return {
    mode: 'watch',
    cadence,
    match: null,
    exit: EXIT,
    game,
    me: 'w',
    clock,
    end,
    opponent: seat(players?.b),
    player: seat(players?.w),
    searching: false,
    opponentOnline: true,
    drawOffer: null,
    chat,
    connected,
    ping,
    play: nothing,
    resign: nothing,
    offerDraw: nothing,
    acceptDraw: nothing,
    declineDraw: nothing,
    sendChat: nothing,
    cancelSearch: nothing,
  }
}
