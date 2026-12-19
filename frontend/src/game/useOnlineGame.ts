import { useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Chess, type Color } from 'chess.js'
import { useAuth } from '../auth/AuthProvider'
import type { Cadence } from './cadences'
import { reasonLabel, resultLabel } from './labels'
import { otherColor, type ChatLine, type End, type SeatInfo, type Session } from './session'
import { useClock } from './useClock'
import { useGameSocket } from './useGameSocket'
import { usePing } from './usePing'

type ServerPlayer = { pseudo: string; elo: number }

export const toSeconds = (clock: Record<Color, number>) => ({ w: clock.w / 1000, b: clock.b / 1000 })

// A game run by the server: this hook mirrors its state.
export type Known = { match: number | null; challenge: number | null }

// `known` names an opponent already chosen: a tournament match, or a challenge sent in the chat.
export function useOnlineGame(cadence: Cadence, { match, challenge }: Known, exit: string): Session {
  const { user, refresh } = useAuth()
  const navigate = useNavigate()
  const game = useRef(new Chess()).current
  const [moveCount, moved] = useReducer((n: number) => n + 1, 0)
  const [me, setMe] = useState<Color>('w')
  const [players, setPlayers] = useState<Record<Color, ServerPlayer> | null>(null)
  const [end, setEnd] = useState<End | null>(null)
  const [chat, setChat] = useState<ChatLine[]>([])
  const [drawOffer, setDrawOffer] = useState<'in' | 'out' | null>(null)
  const [opponentOnline, setOpponentOnline] = useState(true)
  const [clock, setClock] = useClock(game, cadence.minutes * 60, !end && moveCount > 0 && game.history().length > 0)

  const mine = (line: ChatLine) => ({ ...line, from: line.from === user?.pseudo ? 'Vous' : line.from })

  const { connected, send } = useGameSocket(
    () => !players && send(match ? { t: 'seek', match } : challenge ? { t: 'seek', challenge } : { t: 'seek', cadence: cadence.id }),
    {
      game(m) {
        game.reset()
        m.moves.forEach((san: string) => game.move(san))
        setMe(m.color)
        setPlayers({ w: m.white, b: m.black })
        setClock(toSeconds(m.clock))
        setChat(m.chat.map(mine))
        setDrawOffer(m.drawOffer ? 'in' : null)
        setOpponentOnline(m.opponentOnline)
        moved()
      },
      move(m) {
        game.move(m.san)
        setClock(toSeconds(m.clock))
        setDrawOffer(null)
        moved()
      },
      // Before the game starts, an error means the match cannot be played.
      error: () => !players && navigate(exit, { replace: true }),
      pong: () => pong(),
      draw: () => setDrawOffer('in'),
      chat: (m) => setChat((lines) => [...lines, mine(m)]),
      presence: (m) => setOpponentOnline(m.online),
      end(m) {
        const loser = m.result === 'loss' ? me : otherColor(me)
        const elo = `${m.delta > 0 ? '+' : ''}${m.delta} ELO, nouveau classement ${m.elo}`
        setEnd({
          result: m.result,
          title: resultLabel[m.result as keyof typeof resultLabel],
          text: `${reasonLabel[m.reason] ?? m.reason} · ${elo}`,
          flagged: m.reason === 'time' ? loser : undefined,
        })
        refresh()
      },
    },
  )
  const { ping, received: pong } = usePing(connected, () => send({ t: 'ping' }))

  const seat = (player: ServerPlayer): SeatInfo => ({ name: player.pseudo, elo: player.elo, avatar: player.pseudo === user?.pseudo ? user.avatar : null })
  const waiting: SeatInfo = { name: match || challenge ? 'En attente de votre adversaire…' : 'Recherche d’un adversaire…', elo: null }

  return {
    mode: 'online',
    cadence,
    match,
    challenge,
    exit,
    game,
    me,
    clock,
    end,
    opponent: players ? seat(players[otherColor(me)]) : waiting,
    player: players ? seat(players[me]) : { name: user!.pseudo, elo: user!.elo, avatar: user!.avatar },
    searching: !players && !end,
    opponentOnline,
    drawOffer,
    chat,
    connected,
    ping,
    play: (move) => send({ t: 'move', ...move }),
    resign: () => send({ t: 'resign' }),
    offerDraw() {
      send({ t: 'draw' })
      setDrawOffer('out')
    },
    acceptDraw: () => send({ t: 'draw' }),
    declineDraw: () => setDrawOffer(null),
    sendChat: (text) => send({ t: 'chat', text }),
    cancelSearch() {
      send({ t: 'cancel' })
      navigate(exit, { replace: true })
    },
  }
}
