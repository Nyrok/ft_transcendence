import { useEffect, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Chess, type Color } from 'chess.js'
import { useAuth } from '../auth/AuthProvider'
import type { Cadence } from './cadences'
import { reasonLabel, resultLabel } from './labels'
import { otherColor, type ChatLine, type End, type SeatInfo, type Session } from './session'
import { usePing } from './usePing'

type ServerPlayer = { pseudo: string; elo: number }
type Link = 'connecting' | 'open' | 'closed'

const RETRY_MS = 1500
const SESSION_OPENED_ELSEWHERE = 4000
const socketUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`
const seconds = (clock: Record<Color, number>) => ({ w: clock.w / 1000, b: clock.b / 1000 })

// A game run by the server: this hook mirrors its state and reconnects when the socket drops.
export function useOnlineGame(cadence: Cadence, match: number | null, exit: string): Session {
  const { user, refresh } = useAuth()
  const navigate = useNavigate()
  const game = useRef(new Chess()).current
  const socket = useRef<WebSocket | null>(null)
  const [, moved] = useReducer((n: number) => n + 1, 0)
  const [link, setLink] = useState<Link>('connecting')
  const [me, setMe] = useState<Color>('w')
  const [players, setPlayers] = useState<Record<Color, ServerPlayer> | null>(null)
  const [clock, setClock] = useState({ w: cadence.minutes * 60, b: cadence.minutes * 60 })
  const [end, setEnd] = useState<End | null>(null)
  const [chat, setChat] = useState<ChatLine[]>([])
  const [drawOffer, setDrawOffer] = useState<'in' | 'out' | null>(null)
  const [opponentOnline, setOpponentOnline] = useState(true)

  const send = (message: object) => socket.current?.readyState === WebSocket.OPEN && socket.current.send(JSON.stringify(message))
  const connected = link === 'open'
  const { ping, received: pong } = usePing(connected, () => send({ t: 'ping' }))

  useEffect(() => {
    let stopped = false
    let started = false
    let myColor: Color = 'w'
    let retry: ReturnType<typeof setTimeout>
    const mine = (line: ChatLine) => ({ ...line, from: line.from === user?.pseudo ? 'Vous' : line.from })

    const handlers: Record<string, (m: any) => void> = {
      game(m) {
        started = true
        myColor = m.color
        game.reset()
        m.moves.forEach((san: string) => game.move(san))
        setMe(m.color)
        setPlayers({ w: m.white, b: m.black })
        setClock(seconds(m.clock))
        setChat(m.chat.map(mine))
        setDrawOffer(m.drawOffer ? 'in' : null)
        setOpponentOnline(m.opponentOnline)
        moved()
      },
      move(m) {
        game.move(m.san)
        setClock(seconds(m.clock))
        setDrawOffer(null)
        moved()
      },
      // Before the game starts, an error means the match cannot be played.
      error: () => !started && navigate(exit, { replace: true }),
      pong,
      draw: () => setDrawOffer('in'),
      chat: (m) => setChat((lines) => [...lines, mine(m)]),
      presence: (m) => setOpponentOnline(m.online),
      end(m) {
        const loser = m.result === 'loss' ? myColor : otherColor(myColor)
        const elo = `${m.delta > 0 ? '+' : ''}${m.delta} ELO, nouveau classement ${m.elo}`
        setEnd({
          result: m.result,
          title: resultLabel[m.result as keyof typeof resultLabel],
          text: `${reasonLabel[m.reason] ?? m.reason} · ${elo}`,
          flagged: m.reason === 'time' ? loser : undefined,
        })
        refresh()
      },
    }

    function connect() {
      const ws = new WebSocket(socketUrl())
      socket.current = ws
      ws.onopen = () => {
        setLink('open')
        if (!started) ws.send(JSON.stringify(match ? { t: 'seek', match } : { t: 'seek', cadence: cadence.id }))
      }
      ws.onclose = (e) => {
        setLink('closed')
        if (!stopped && e.code !== SESSION_OPENED_ELSEWHERE) retry = setTimeout(connect, RETRY_MS)
      }
      ws.onmessage = (e) => {
        const message = JSON.parse(e.data)
        handlers[message.t]?.(message)
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retry)
      const ws = socket.current!
      ws.onmessage = null
      // Closing a socket that is still connecting logs a browser warning.
      if (ws.readyState === WebSocket.CONNECTING) ws.onopen = () => ws.close()
      else ws.close()
    }
  }, [])

  const seat = (player: ServerPlayer): SeatInfo => ({ name: player.pseudo, elo: player.elo, avatar: player.pseudo === user?.pseudo ? user.avatar : null })
  const waiting: SeatInfo = { name: match ? 'En attente de votre adversaire…' : 'Recherche d’un adversaire…', elo: null }

  return {
    mode: 'online',
    cadence,
    match,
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
    play: (move) => void send({ t: 'move', ...move }),
    resign: () => void send({ t: 'resign' }),
    offerDraw() {
      send({ t: 'draw' })
      setDrawOffer('out')
    },
    acceptDraw: () => void send({ t: 'draw' }),
    declineDraw: () => setDrawOffer(null),
    sendChat: (text) => void send({ t: 'chat', text }),
    cancelSearch() {
      send({ t: 'cancel' })
      navigate(exit, { replace: true })
    },
  }
}
