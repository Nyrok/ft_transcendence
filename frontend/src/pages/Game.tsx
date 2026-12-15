import { useEffect, useMemo, useReducer, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, ClipboardList, Flag, Handshake, ListOrdered, MessageSquare, RotateCcw, Send, Undo2, X } from 'lucide-react'
import AppShell from '../components/AppShell'
import Board from '../components/Board'
import { Connection, EvalBar, Seat as SeatLine, Table, Tabs } from '../components/Table'
import { Dialog, MoveBadge, Spinner, btn } from '../components/ui'
import { useAuth } from '../lib/auth'
import { OPENING_LINE, comment, verdict } from '../lib/commentary'
import { cadenceLabel, cadences, coach, liveGame, reasonLabel } from '../lib/data'
import { MATE, RATINGS, classify, estimateElo, ratingLabel, type Rating, type Review } from '../lib/review'

type Mode = 'online' | 'ia' | 'direct'
type Tab = 'partie' | 'chat' | 'bilan'
/** `result` is from the user's side, null when watching. */
type End = { result: 'win' | 'loss' | 'draw' | null; title: string; text: string; /** Side whose clock ran out. */ flagged?: Color }
type Seat = { name: string; elo: number | null; avatar?: string | null }
type ServerPlayer = { pseudo: string; elo: number }
type ChatLine = { from: string; text: string; time: string }

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

// TODO: stand-in AI until the minimax engine (P5): the best capture two times out of
// three, a random move otherwise. Online games go through the backend.
function stubMove(game: Chess): Move {
  const moves = game.moves({ verbose: true })
  const best = [...moves].sort((a, b) => (b.captured ? VALUE[b.captured] : 0) - (a.captured ? VALUE[a.captured] : 0))[0]
  return best.captured && Math.random() < 2 / 3 ? best : moves[Math.floor(Math.random() * moves.length)]
}

const FR: Record<string, string> = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' }
/** SAN with French piece letters. */
const frSan = (san: string) => san.replace(/[NBRQK]/g, (c) => FR[c])
const BAD: Rating[] = ['blunder', 'miss', 'mistake', 'inaccuracy']

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    addEventListener('online', update)
    addEventListener('offline', update)
    return () => {
      removeEventListener('online', update)
      removeEventListener('offline', update)
    }
  }, [])
  return online
}

export default function Game() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user, refresh } = useAuth()
  const mode = (params.get('mode') ?? 'online') as Mode
  const cadence = cadences.find((c) => c.id === params.get('cadence')) ?? cadences[2]
  // A tournament match: the opponent is known, both players have to show up.
  const match = Number(params.get('match')) || null
  const tournament = params.get('tournoi')
  const exit = tournament ? `/tournois/${tournament}` : '/jouer'
  const spectator = mode === 'direct'
  const online = mode === 'online'
  const [me, setMe] = useState<Color>('w')

  const game = useRef(new Chess()).current
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const [clock, setClock] = useState({ w: cadence.minutes * 60, b: cadence.minutes * 60 })
  const [end, setEnd] = useState<End | null>(null)
  const [view, setView] = useState<number | null>(null) // ply being reviewed, null = live
  const [dialog, setDialog] = useState<'abandon' | 'nulle' | null>(null)
  const [tab, setTab] = useState<Tab>('partie')
  const [reviews, setReviews] = useState<Review[]>([])
  const [chat, setChat] = useState<ChatLine[]>(spectator ? [{ from: liveGame.black.name, text: 'Bonne partie.', time: '14:32' }] : [])
  const browserOnline = useOnline()

  // Online game state, driven by the backend over WebSocket.
  const socket = useRef<WebSocket | null>(null)
  const [link, setLink] = useState<'connecting' | 'open' | 'closed'>('connecting')
  const [players, setPlayers] = useState<Record<Color, ServerPlayer> | null>(null)
  const [drawOffer, setDrawOffer] = useState<'in' | 'out' | null>(null)
  const [opponentOnline, setOpponentOnline] = useState(true)
  const connected = online ? link === 'open' : browserOnline
  // Round trip to the server in ms: over the game socket online, over HTTP otherwise.
  const [ping, setPing] = useState<number | null>(null)
  const pingSent = useRef(0)
  useEffect(() => {
    if (!connected) return setPing(null)
    function measure() {
      pingSent.current = performance.now()
      if (online) return void sendWs({ t: 'ping' })
      fetch('/api/me', { cache: 'no-store' }).then(
        () => setPing(Math.round(performance.now() - pingSent.current)),
        () => setPing(null),
      )
    }
    measure()
    const timer = setInterval(measure, 5000)
    return () => clearInterval(timer)
  }, [connected])
  const them: Color = me === 'w' ? 'b' : 'w'
  const seat = (p: ServerPlayer): Seat => ({ name: p.pseudo, elo: p.elo, avatar: p.pseudo === user?.pseudo ? user.avatar : null })

  const opponent: Seat = spectator
    ? liveGame.black
    : mode === 'ia'
      ? { name: coach.name, elo: null, avatar: coach.avatar }
      : players
        ? seat(players[them])
        : { name: match ? 'En attente de votre adversaire…' : 'Recherche d’un adversaire…', elo: null }
  const bottom: Seat = spectator ? liveGame.white : players ? seat(players[me]) : user ? { name: user.pseudo, elo: user.elo, avatar: user.avatar } : { name: 'Invité', elo: null }

  const history = game.history({ verbose: true })
  const last = history.at(-1)

  function finish(e: End) {
    setEnd(e)
    setDialog(null)
    setTab('bilan')
  }

  function checkEnd() {
    if (game.isCheckmate()) {
      const winner = game.turn() === 'w' ? 'b' : 'w'
      finish(
        spectator
          ? { result: null, title: 'Échec et mat', text: `Victoire des ${winner === 'w' ? 'Blancs' : 'Noirs'}` }
          : winner === me
            ? { result: 'win', title: 'Victoire', text: 'Échec et mat' }
            : { result: 'loss', title: 'Défaite', text: 'Échec et mat' },
      )
    } else if (game.isDraw()) {
      const why = game.isStalemate()
        ? 'Pat'
        : game.isThreefoldRepetition()
          ? 'Triple répétition'
          : game.isInsufficientMaterial()
            ? 'Matériel insuffisant'
            : 'Règle des 50 coups'
      finish({ result: spectator ? null : 'draw', title: 'Nulle', text: why })
    }
  }

  const sendWs = (msg: object) => socket.current?.readyState === WebSocket.OPEN && socket.current.send(JSON.stringify(msg))

  function play(move: string | { from: Square; to: Square; promotion?: PieceSymbol }) {
    if (online) return void sendWs({ t: 'move', ...(move as object) })
    const mover = game.turn()
    game.move(move)
    if (cadence.inc) setClock((c) => ({ ...c, [mover]: c[mover] + cadence.inc }))
    setView(null)
    rerender()
    checkEnd()
  }

  // Online: connect, seek an opponent, then mirror the server state. Reconnects on drops.
  useEffect(() => {
    if (!online) return
    let stopped = false
    let started = false
    let mine: Color = 'w' // our colour, known once the game starts
    let retry: ReturnType<typeof setTimeout>
    const secs = (c: Record<Color, number>) => ({ w: c.w / 1000, b: c.b / 1000 })
    const line = (m: ChatLine) => ({ ...m, from: m.from === user?.pseudo ? 'Vous' : m.from })

    function connect() {
      const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`)
      socket.current = ws
      ws.onopen = () => {
        setLink('open')
        if (!started) ws.send(JSON.stringify(match ? { t: 'seek', match } : { t: 'seek', cadence: cadence.id }))
      }
      ws.onclose = (e) => {
        setLink('closed')
        if (!stopped && e.code !== 4000) retry = setTimeout(connect, 1500)
      }
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data)
        if (m.t === 'game') {
          started = true
          game.reset()
          m.moves.forEach((san: string) => game.move(san))
          setMe(m.color)
          mine = m.color
          setPlayers({ w: m.white, b: m.black })
          setClock(secs(m.clock))
          setChat(m.chat.map(line))
          setDrawOffer(m.drawOffer ? 'in' : null)
          setOpponentOnline(m.opponentOnline)
          setView(null)
          rerender()
        } else if (m.t === 'move') {
          game.move(m.san)
          setClock(secs(m.clock))
          setDrawOffer(null)
          setView(null)
          rerender()
        } else if (m.t === 'error' && !started) {
          // The match is not playable (already decided, or not ours).
          navigate(exit, { replace: true })
        } else if (m.t === 'pong') setPing(Math.round(performance.now() - pingSent.current))
        else if (m.t === 'draw') setDrawOffer('in')
        else if (m.t === 'chat') setChat((c) => [...c, line(m)])
        else if (m.t === 'presence') setOpponentOnline(m.online)
        else if (m.t === 'end') {
          const elo = `${m.delta > 0 ? '+' : ''}${m.delta} ELO, nouveau classement ${m.elo}`
          const title = m.result === 'win' ? 'Victoire' : m.result === 'draw' ? 'Nulle' : 'Défaite'
          const flagged = m.reason !== 'time' ? undefined : (m.result === 'loss') === (mine === 'w') ? 'w' : 'b'
          finish({ result: m.result, title, text: `${reasonLabel[m.reason] ?? m.reason} · ${elo}`, flagged })
          refresh()
        }
      }
    }
    connect()
    return () => {
      stopped = true
      clearTimeout(retry)
      const ws = socket.current!
      ws.onmessage = null
      // Closing a socket that is still connecting logs a browser warning: close it once open.
      if (ws.readyState === WebSocket.CONNECTING) ws.onopen = () => ws.close()
      else ws.close()
    }
  }, [])

  // Opponent / replay loop.
  useEffect(() => {
    if (end || online) return
    if (spectator) {
      const next = liveGame.moves[game.history().length]
      if (!next) return
      const t = setTimeout(() => play(next), 2500)
      return () => clearTimeout(t)
    }
    if (game.turn() === me) return
    const t = setTimeout(() => play(stubMove(game).san), 600 + Math.random() * 1400)
    return () => clearTimeout(t)
  }, [history.length, end])

  // Clocks. TODO: client-side only; the server owns the real clocks (P2).
  useEffect(() => {
    if (end || history.length === 0) return
    const t = setInterval(() => {
      const side = game.turn()
      setClock((c) => ({ ...c, [side]: Math.max(0, c[side] - 1) }))
    }, 1000)
    return () => clearInterval(t)
  }, [end, history.length > 0])

  const flagged = clock.w === 0 ? 'w' : clock.b === 0 ? 'b' : null
  useEffect(() => {
    if (!flagged || end || spectator || online) return
    finish(
      flagged === me
        ? { result: 'loss', title: 'Défaite', text: 'Temps écoulé', flagged }
        : { result: 'win', title: 'Victoire', text: 'Temps écoulé', flagged },
    )
  }, [flagged])

  // Move classification, one ply per tick so the board never freezes.
  // Online it only starts once the game is over: rating moves live would be outside help.
  const reviewing = !online || !!end
  useEffect(() => {
    const next = reviews.length
    if (!reviewing || next >= history.length) return
    const t = setTimeout(() => {
      const review = classify(game.history(), next)
      setReviews((r) => (r.length === next ? [...r, review] : r))
    }, 0)
    return () => clearTimeout(t)
  }, [reviewing, reviews.length, history.length])

  const shown = useMemo(() => {
    if (view === null) return game
    const g = new Chess()
    history.slice(0, view).forEach((m) => g.move(m.san))
    return g
  }, [view, history.length])
  const shownLast = view === null ? last : history[view - 1]
  const ply = view ?? history.length
  // Evaluation of the position on screen; the last known one while the newest move is being analysed.
  const shownEval = reviews[Math.min(ply, reviews.length) - 1]?.eval ?? 0
  const goto = (to: number) => setView(to >= history.length ? null : to)

  const moveList = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (view === null) moveList.current?.scrollTo({ top: moveList.current.scrollHeight })
  }, [history.length, view, tab])

  // The commentator only shows up against the AI.
  const remark = (i: number) => (mode === 'ia' ? comment(history[i], reviews[i], history[i].color === me, i) : null)
  // What the coach has said up to the position on screen: stepping back through the moves steps back through its remarks.
  const said = reviews.slice(0, ply).flatMap((_, i) => {
    const text = remark(i)
    return text ? [{ ply: i + 1, text }] : []
  })

  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const input = e.currentTarget.elements.namedItem('msg') as HTMLInputElement
    if (!input.value.trim()) return
    const text = input.value.trim().slice(0, 300)
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    if (online) sendWs({ t: 'chat', text })
    else setChat([...chat, { from: 'Vous', text, time }])
    input.value = ''
  }

  // Once the game is over the result is in the summary tab, not repeated here.
  const status = end
    ? ''
    : spectator
      ? `Trait aux ${game.turn() === 'w' ? 'Blancs' : 'Noirs'}`
      : online && !players
        ? '' // already said in the opponent's seat
        : online && !opponentOnline
          ? `${opponent.name} s’est déconnecté, sa pendule tourne`
          : drawOffer === 'in'
            ? `${opponent.name} propose la nulle`
            : game.turn() === me
              ? game.inCheck()
                ? 'Vous êtes en échec, à vous de jouer'
                : 'À vous de jouer'
              : `${opponent.name} réfléchit…`

  const searching = online && !players && !end

  const seatLine = (p: Seat, color: Color) => (
    <SeatLine name={p.name} elo={p.elo} avatar={p.avatar} crown={online && !!players && p.elo !== null && p.elo > ((p === opponent ? bottom : opponent).elo ?? Infinity)} waiting={searching && p === opponent} says={mode === 'ia' && p === opponent ? (said.at(-1)?.text ?? OPENING_LINE) : undefined} clock={fmt(clock[color])} running={game.turn() === color && !end && history.length > 0} low={clock[color] < 20} />
  )

  const tabs = [
    ...(end ? [{ id: 'bilan' as const, label: 'Bilan', icon: ClipboardList }] : []),
    { id: 'partie' as const, label: 'Partie', icon: ListOrdered },
    ...(mode === 'ia' ? [] : [{ id: 'chat' as const, label: 'Discussion', icon: MessageSquare }]),
  ]

  const count = (color: Color, rating: Rating) => reviews.filter((r, i) => r.rating === rating && history[i].color === color).length
  const analysed = reviews.length >= history.length
  const estimate = estimateElo(reviews.filter((_, i) => history[i].color === me))
  const worst = reviews
    .map((review, i) => ({ review, i }))
    .filter(({ review, i }) => history[i].color === me && BAD.includes(review.rating))
    .sort((a, b) => b.review.loss - a.review.loss)
    .slice(0, 3)

  return (
    <AppShell wide>
      <Table
        corner={<Connection ping={ping} offline={!connected} />}
        board={
          <>
            {seatLine(opponent, them)}
            <div className="flex gap-1.5">
              {/* Shown with the move ratings: live against the AI, after the game online. */}
              {reviewing && <EvalBar cp={shownEval} mate={Math.abs(shownEval) >= MATE ? (shownEval > 0 ? 'w' : 'b') : null} delivered={shown.isCheckmate()} flipped={me === 'b'} />}
              <div className="min-w-0 flex-1">
                <Board
                  game={shown}
                  orientation={me}
                  playable={spectator || end || view !== null || (online && !players) ? null : me}
                  lastMove={shownLast}
                  mark={ply > 0 ? reviews[ply - 1]?.rating : null}
                  flagged={view === null ? end?.flagged : null}
                  onMove={(from, to, promotion) => play({ from, to, promotion })}
                />
              </div>
            </div>
            {seatLine(bottom, me)}
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 pb-1 text-xs text-mute">
              <span aria-live="polite" className="flex items-center gap-1.5">
                {/* Waiting for the opponent's move. */}
                {!end && !searching && !spectator && game.turn() !== me && <Spinner className="size-3" />}
                {status}
              </span>
              <span className="flex items-center gap-3">
                <Connection ping={ping} offline={!connected} className="lg:hidden" />
                <span>
                  {cadenceLabel(cadence.id)}
                  {spectator ? ' · démo' : mode === 'ia' ? '' : match ? ' · match de tournoi' : ' · classée'}
                </span>
              </span>
            </div>
            {drawOffer === 'in' && !end && (
              <div className="flex gap-2 pb-2">
                <button className={`${btn('primary')} flex-1`} onClick={() => sendWs({ t: 'draw' })}>
                  Accepter la nulle
                </button>
                <button className={`${btn('secondary')} flex-1`} onClick={() => setDrawOffer(null)}>
                  Continuer à jouer
                </button>
              </div>
            )}
          </>
        }
        panel={
          <>
            <Tabs tabs={tabs} value={tab} onChange={setTab} />

            {tab === 'partie' && (
              <>
                <ol ref={moveList} aria-label="Coups" className="min-h-24 flex-1 overflow-y-auto px-4 py-3 max-lg:max-h-56">
                  {Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => (
                    <li key={i} className="grid grid-cols-[1.75rem_1fr_1fr] items-center py-0.5">
                      <span className="text-mute">{i + 1}</span>
                      {[2 * i, 2 * i + 1].map((k) =>
                        history[k] ? (
                          <button
                            key={k}
                            onClick={() => goto(k + 1)}
                            aria-current={ply === k + 1}
                            className={`-ml-1 flex items-center gap-1.5 justify-self-start rounded px-1.5 py-0.5 font-medium hover:bg-raised ${ply === k + 1 ? 'bg-raised' : ''}`}
                          >
                            {reviews[k] && <MoveBadge rating={reviews[k].rating} />}
                            {frSan(history[k].san)}
                          </button>
                        ) : (
                          <span key={k} />
                        ),
                      )}
                    </li>
                  ))}
                  {history.length === 0 && (
                    <li className="flex items-center gap-2 text-mute">
                      {searching && <Spinner />}
                      {searching ? (match ? 'En attente de votre adversaire…' : `Recherche d’un adversaire en ${cadence.name}…`) : 'Aucun coup pour l’instant.'}
                    </li>
                  )}
                </ol>

                <div className="grid grid-cols-4 border-t border-line">
                  {(
                    [
                      [ChevronFirst, 'Début', 0],
                      [ChevronLeft, 'Coup précédent', Math.max(0, ply - 1)],
                      [ChevronRight, 'Coup suivant', ply + 1],
                      [ChevronLast, 'Position actuelle', history.length],
                    ] as const
                  ).map(([Icon, aria, to]) => (
                    <button key={aria} aria-label={aria} title={aria} className="grid h-9 place-items-center text-mute hover:bg-raised hover:text-paper" onClick={() => goto(to)}>
                      <Icon className="size-4" />
                    </button>
                  ))}
                </div>

                {mode === 'ia' && (
                  <div className="flex items-end gap-2.5 border-t border-line px-4 py-3" aria-live="polite">
                    <img src={coach.avatar} alt="" className="size-10 shrink-0 rounded-full object-cover" />
                    <div className="grid min-w-0 flex-1 justify-items-start gap-1.5">
                      <p className="text-xs font-semibold">{coach.name}</p>
                      {/* The remark before: smaller, and a click goes back to the move it was about. */}
                      {said.length > 1 && (
                        <button onClick={() => goto(said.at(-2)!.ply)} title="Revenir à ce coup" className="rounded-lg bg-raised/60 px-2.5 py-1.5 text-left text-xs leading-snug text-mute hover:bg-raised hover:text-paper">
                          {said.at(-2)!.text}
                        </button>
                      )}
                      <p className="relative min-h-14 w-full rounded-xl rounded-bl-none bg-raised px-3 py-2.5 text-[0.95rem] font-medium leading-snug before:absolute before:-left-1.5 before:bottom-0 before:border-b-8 before:border-l-8 before:border-b-raised before:border-l-transparent">
                        {said.at(-1)?.text ?? OPENING_LINE}
                      </p>
                    </div>
                  </div>
                )}

                {searching && (
                  <div className="border-t border-line p-4">
                    <button
                      className={`${btn('secondary')} w-full`}
                      onClick={() => {
                        sendWs({ t: 'cancel' })
                        navigate(exit, { replace: true })
                      }}
                    >
                      <X />
                      {match ? 'Retour au tournoi' : 'Annuler la recherche'}
                    </button>
                  </div>
                )}

                {!spectator && !end && !searching && (
                  <div className="flex gap-2 border-t border-line p-4">
                    {online && (
                      <button className={`${btn('secondary')} flex-1`} disabled={!players || drawOffer === 'out'} onClick={() => setDialog('nulle')}>
                        <Handshake />
                        {drawOffer === 'out' ? 'Nulle proposée' : 'Nulle'}
                      </button>
                    )}
                    <button className={`${btn('secondary')} flex-1`} disabled={online && !players} onClick={() => setDialog('abandon')}>
                      <Flag />
                      Abandonner
                    </button>
                  </div>
                )}
              </>
            )}

            {tab === 'chat' && (
              <>
                <ul className="grid min-h-24 flex-1 content-start gap-3 overflow-y-auto px-4 py-3 max-lg:max-h-64" aria-live="polite">
                  {chat.map((m, i) => (
                    <li key={i}>
                      <p className="text-xs text-mute">
                        <b className={`font-semibold ${m.from === 'Vous' ? '' : 'text-paper'}`}>{m.from}</b> · {m.time}
                      </p>
                      <p>{m.text}</p>
                    </li>
                  ))}
                  {chat.length === 0 && <li className="text-mute">Aucun message pour l’instant.</li>}
                </ul>
                <form onSubmit={send} className="flex gap-2 border-t border-line p-4">
                  <label htmlFor="msg" className="sr-only">
                    Message
                  </label>
                  <input id="msg" name="msg" maxLength={300} autoComplete="off" placeholder="Écrire un message…" className="h-9 min-w-0 flex-1 rounded border border-line bg-ink px-3 placeholder:text-mute/60 focus:border-accent focus:outline-none" />
                  <button className={btn('primary')} aria-label="Envoyer">
                    <Send />
                  </button>
                </form>
              </>
            )}

            {tab === 'bilan' && end && (
              <div className="flex-1 overflow-y-auto">
                <div className="px-4 py-4">
                  <p className="text-xs text-mute">
                    {end.title} · {end.text}
                  </p>
                  {!analysed ? (
                    <p className="mt-3 flex items-center gap-2 text-mute">
                      <Spinner />
                      Analyse des coups… {reviews.length}/{history.length}
                    </p>
                  ) : spectator ? null : estimate === null ? (
                    mode === 'ia' && <p className="mt-2 text-base font-medium leading-snug">{verdict(end.result ?? 'draw', null, user?.elo ?? null)}</p>
                  ) : (
                    <>
                      <p className="mt-2 text-7xl font-extrabold leading-[0.9] tracking-tight">{estimate}</p>
                      <p className="mt-2 text-base font-medium leading-snug">
                        ELO estimé de cette partie.
                        {mode === 'ia' && (
                          <>
                            <br />
                            {verdict(end.result ?? 'draw', estimate, user?.elo ?? null)}
                          </>
                        )}
                      </p>
                    </>
                  )}
                </div>

                {analysed && worst.length > 0 && (
                  <ol className="border-t border-line">
                    {worst.map(({ review, i }) => (
                      <li key={i} className="border-b border-line">
                        <button onClick={() => goto(i + 1)} className="grid w-full grid-cols-[1.5rem_1fr] items-center px-4 py-2 text-left hover:bg-raised">
                          <MoveBadge rating={review.rating} />
                          <b className="font-semibold">
                            {Math.floor(i / 2) + 1}.{history[i].color === 'b' ? '..' : ''} {frSan(history[i].san)}
                          </b>
                          <span className={`col-start-2 ${mode === 'ia' ? 'text-[0.95rem] font-medium leading-snug' : 'text-xs text-mute'}`}>{remark(i) ?? ratingLabel[review.rating]}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}

                {analysed && history.length > 0 && (
                  <table className="w-full">
                    <thead>
                      <tr className="text-xs text-mute">
                        <th className="w-16 px-2 py-2 font-medium">{bottom.name}</th>
                        <th />
                        <th className="w-16 px-2 py-2 font-medium">{opponent.name}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {RATINGS.map((r) => (
                        <tr key={r} className="border-t border-line">
                          <td className="py-1.5 text-center font-semibold">{count(me, r) || '–'}</td>
                          <td className="flex items-center gap-2 py-1.5">
                            <MoveBadge rating={r} />
                            {ratingLabel[r]}
                          </td>
                          <td className="py-1.5 text-center font-semibold">{count(them, r) || '–'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <div className="flex gap-2 border-t border-line p-4">
                  {!spectator && !match && (
                    <button className={`${btn('primary')} flex-1`} onClick={() => navigate(0)}>
                      <RotateCcw />
                      {mode === 'ia' ? 'Revanche' : 'Rejouer'}
                    </button>
                  )}
                  <Link to={exit} replace className={`${btn(match ? 'primary' : 'secondary')} flex-1`}>
                    <Undo2 />
                    {match ? 'Retour au tournoi' : 'Retour'}
                  </Link>
                </div>
              </div>
            )}
          </>
        }
      />

      <Dialog open={dialog === 'abandon'} onClose={() => setDialog(null)} title="Abandonner la partie ?">
        <p>La partie s’arrête et la victoire revient à votre adversaire.</p>
        <div className="flex gap-2">
          <button
            className={`${btn('primary')} flex-1`}
            onClick={() => {
              if (!online) return finish({ result: 'loss', title: 'Défaite', text: 'Abandon' })
              sendWs({ t: 'resign' })
              setDialog(null)
            }}
          >
            Abandonner
          </button>
          <button className={`${btn('secondary')} flex-1`} onClick={() => setDialog(null)}>
            Annuler
          </button>
        </div>
      </Dialog>

      <Dialog open={dialog === 'nulle'} onClose={() => setDialog(null)} title="Proposer la nulle ?">
        <p>{opponent.name} pourra l’accepter ou continuer à jouer.</p>
        <div className="flex gap-2">
          <button
            className={`${btn('primary')} flex-1`}
            onClick={() => {
              sendWs({ t: 'draw' })
              setDrawOffer('out')
              setDialog(null)
            }}
          >
            Proposer
          </button>
          <button className={`${btn('secondary')} flex-1`} onClick={() => setDialog(null)}>
            Annuler
          </button>
        </div>
      </Dialog>
    </AppShell>
  )
}
