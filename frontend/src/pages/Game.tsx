import { useEffect, useMemo, useReducer, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'
import AppShell from '../components/AppShell'
import Board from '../components/Board'
import { Avatar, Dialog, OnlineDot, btn, card } from '../components/ui'
import { useAuth } from '../lib/auth'
import { aiLevels, cadences, liveGame } from '../lib/data'

type Mode = 'online' | 'ia' | 'direct'
type End = { title: string; text: string }

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

// TODO: stand-in opponent so the UI is playable today. Online games move to the
// WebSocket server (P1/P2), the AI to the minimax engine (P5). Level 1 plays randomly,
// higher levels take the best capture more often.
function stubMove(game: Chess, level: number): Move {
  const moves = game.moves({ verbose: true })
  const best = [...moves].sort((a, b) => (b.captured ? VALUE[b.captured] : 0) - (a.captured ? VALUE[a.captured] : 0))[0]
  return best.captured && Math.random() < level / 3 ? best : moves[Math.floor(Math.random() * moves.length)]
}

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
  const { user } = useAuth()
  const mode = (params.get('mode') ?? 'online') as Mode
  const cadence = cadences.find((c) => c.id === params.get('cadence')) ?? cadences[1]
  const level = aiLevels.find((l) => l.level === Number(params.get('level'))) ?? aiLevels[1]
  const me: Color = 'w'
  const spectator = mode === 'direct'

  const game = useRef(new Chess()).current
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const [clock, setClock] = useState({ w: cadence.minutes * 60, b: cadence.minutes * 60 })
  const [end, setEnd] = useState<End | null>(null)
  const [view, setView] = useState<number | null>(null) // ply being reviewed, null = live
  const [dialog, setDialog] = useState<'abandon' | 'nulle' | 'fin' | null>(null)
  const [chat, setChat] = useState(
    mode === 'ia' ? [] : [{ from: spectator ? liveGame.black.name : 'Léa', text: 'Bonne partie ! 👋', time: '14:32' }],
  )
  const online = useOnline()

  const opponent = spectator
    ? liveGame.black
    : mode === 'ia'
      ? { name: `IA · Niveau ${level.level}`, elo: level.elo }
      : { name: 'Léa', elo: 1284 }
  const bottom = spectator ? liveGame.white : { name: user!.pseudo, elo: user!.elo }

  const history = game.history({ verbose: true })
  const last = history.at(-1)

  function finish(e: End) {
    setEnd(e)
    setDialog('fin')
  }

  function checkEnd() {
    if (game.isCheckmate()) {
      const winner = game.turn() === 'w' ? 'b' : 'w'
      finish(
        spectator
          ? { title: 'Échec et mat', text: `Victoire des ${winner === 'w' ? 'Blancs' : 'Noirs'}.` }
          : winner === me
            ? { title: 'Victoire !', text: 'Échec et mat. Belle partie.' }
            : { title: 'Partie terminée', text: 'Échec et mat. Une partie ne définit pas votre niveau. À la prochaine !' },
      )
    } else if (game.isDraw()) {
      const why = game.isStalemate()
        ? 'Pat'
        : game.isThreefoldRepetition()
          ? 'Triple répétition'
          : game.isInsufficientMaterial()
            ? 'Matériel insuffisant'
            : 'Règle des 50 coups'
      finish({ title: 'Partie nulle', text: `${why}. ½–½` })
    }
  }

  function play(move: string | { from: Square; to: Square; promotion?: PieceSymbol }) {
    const mover = game.turn()
    game.move(move)
    if (cadence.inc) setClock((c) => ({ ...c, [mover]: c[mover] + cadence.inc }))
    setView(null)
    rerender()
    checkEnd()
  }

  // Opponent / replay loop.
  useEffect(() => {
    if (end) return
    if (spectator) {
      const next = liveGame.moves[game.history().length]
      if (!next) return
      const t = setTimeout(() => play(next), 2500)
      return () => clearTimeout(t)
    }
    if (game.turn() === me) return
    const t = setTimeout(() => play(stubMove(game, level.level).san), 600 + Math.random() * 1400)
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
    if (!flagged || end || spectator) return
    finish(
      flagged === me
        ? { title: 'Temps écoulé', text: 'Votre pendule est tombée. 0–1' }
        : { title: 'Victoire au temps !', text: 'La pendule adverse est tombée. 1–0' },
    )
  }, [flagged])

  const shown = useMemo(() => {
    if (view === null) return game
    const g = new Chess()
    history.slice(0, view).forEach((m) => g.move(m.san))
    return g
  }, [view, history.length])
  const shownLast = view === null ? last : history[view - 1]
  const ply = view ?? history.length

  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const input = e.currentTarget.elements.namedItem('msg') as HTMLInputElement
    if (!input.value.trim()) return
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    setChat([...chat, { from: 'Vous', text: input.value.trim().slice(0, 300), time }])
    input.value = ''
  }

  const status = end
    ? end.title
    : spectator
      ? `Au tour des ${game.turn() === 'w' ? 'Blancs' : 'Noirs'} · En direct`
      : game.turn() === me
        ? game.inCheck()
          ? 'Échec ! À vous de jouer'
          : 'À vous de jouer'
        : `${opponent.name} réfléchit…`

  const player = (p: { name: string; elo: number }, color: Color) => (
    <div className={`${card} flex items-center gap-3 px-4 py-3`}>
      <Avatar name={p.name} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          {p.name} <span className="ml-1 font-normal text-lilac-muted">{p.elo.toLocaleString('fr-FR')}</span>
        </p>
        <p className="text-xs text-lilac-muted">{color === 'w' ? 'Blancs' : 'Noirs'}</p>
      </div>
      <span
        className={`rounded-lg px-3 py-1.5 font-mono text-2xl font-bold tabular-nums ${
          game.turn() === color && !end ? 'bg-gold text-plum' : 'bg-plum-deep text-lilac'
        } ${clock[color] < 20 && !end ? 'animate-pulse' : ''}`}
        aria-label={`Pendule ${p.name}`}
      >
        {fmt(clock[color])}
      </span>
    </div>
  )

  return (
    <AppShell>
      {() => (
        <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">
                {cadence.name} · {cadence.time.replace('+', ' + ')}
              </h1>
              <p className="mt-1 text-sm text-lilac-muted">
                {spectator
                  ? `En direct · ${liveGame.spectators} spectateurs`
                  : mode === 'ia'
                    ? 'Entraînement · Partie non classée'
                    : 'Partie classée · Recherche terminée'}
              </p>
            </div>
            <Link to="/lobby" className={btn('secondary')}>
              ← Lobby
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]">
            <div className="grid min-w-0 grid-cols-1 content-start gap-3">
              {player(opponent, 'b')}
              <Board
                game={shown}
                orientation={me}
                playable={spectator || end || view !== null ? null : me}
                lastMove={shownLast}
                onMove={(from, to, promotion) => play({ from, to, promotion })}
              />
              {player(bottom, me)}
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-2 font-semibold text-gold">
                  <span className="size-2 rounded-full bg-gold" aria-hidden /> {status}
                </span>
                <span className={`flex items-center gap-2 ${online ? 'text-lilac-muted' : 'text-rose-300'}`} role="status">
                  {online ? <OnlineDot /> : null}
                  {online ? 'Connexion stable' : 'Connexion perdue · reconnexion…'}
                </span>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 content-start gap-6">
              <section className={`${card} p-6`} aria-label="Coups">
                <h2 className="font-semibold text-gold">Coups</h2>
                <ol className="mt-4 max-h-56 overflow-y-auto">
                  {Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => (
                    <li key={i} className={`grid grid-cols-[2.5rem_1fr_1fr] rounded-lg px-3 py-2 ${Math.ceil(ply / 2) === i + 1 ? 'bg-plum-raised' : ''}`}>
                      <span className="text-lilac-muted">{i + 1}</span>
                      {[2 * i, 2 * i + 1].map((k) =>
                        history[k] ? (
                          <button key={k} onClick={() => setView(k + 1 === history.length ? null : k + 1)} className={`text-left ${ply === k + 1 ? 'font-semibold text-gold' : ''}`}>
                            {history[k].san}
                          </button>
                        ) : (
                          <span key={k} />
                        ),
                      )}
                    </li>
                  ))}
                  {history.length === 0 && <li className="px-3 py-2 text-sm text-lilac-muted">Aucun coup pour l’instant.</li>}
                </ol>
                <div className="mt-4 grid grid-cols-4 gap-2">
                  {(
                    [
                      ['|‹', 'Début', 0],
                      ['‹', 'Coup précédent', Math.max(0, ply - 1)],
                      ['›', 'Coup suivant', Math.min(history.length, ply + 1)],
                      ['›|', 'Position actuelle', history.length],
                    ] as const
                  ).map(([label, aria, to]) => (
                    <button key={aria} aria-label={aria} className={btn('secondary')} onClick={() => setView(to === history.length ? null : to)}>
                      {label}
                    </button>
                  ))}
                </div>
                {last && <p className="mt-4 text-sm text-lilac-muted">Dernier coup : {last.from} → {last.to}</p>}

                {!spectator && (
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <button className={btn('outline')} disabled={!!end || mode === 'ia'} onClick={() => setDialog('nulle')}>
                      ½ Nulle
                    </button>
                    <button className={btn('outline')} disabled={!!end} onClick={() => setDialog('abandon')}>
                      ⚑ Abandonner
                    </button>
                  </div>
                )}
              </section>

              <section className={`${card} p-6`} aria-label="Discussion">
                <h2 className="text-xl font-bold">Discussion</h2>
                <p className="mt-1 text-xs text-lilac-muted">Restez fair-play. Le respect fait partie du jeu.</p>
                <ul className="mt-4 grid max-h-64 gap-2 overflow-y-auto" aria-live="polite">
                  {chat.map((m, i) => (
                    <li key={i} className={`rounded-xl p-3 ${m.from === 'Vous' ? 'bg-plum-deep/60' : 'bg-plum-raised'}`}>
                      <p className={`text-xs font-semibold ${m.from === 'Vous' ? 'text-lilac-muted' : 'text-gold'}`}>
                        {m.from} · {m.time}
                      </p>
                      <p className="mt-1">{m.text}</p>
                    </li>
                  ))}
                </ul>
                <form onSubmit={send} className="mt-3 flex gap-2">
                  <label htmlFor="msg" className="sr-only">
                    Message
                  </label>
                  <input id="msg" name="msg" maxLength={300} autoComplete="off" placeholder="Écrire un message…" className="h-11 min-w-0 flex-1 rounded-xl border border-lilac/15 bg-plum-deep px-4 text-sm placeholder:text-lilac-dim focus:border-gold focus:outline-none" />
                  <button className={btn('primary')}>Envoyer</button>
                </form>
              </section>
            </div>
          </div>

          <Dialog open={dialog === 'abandon'} onClose={() => setDialog(null)} title="Abandonner la partie ?">
            <p>Cette action met fin à la partie en cours et donne la victoire à votre adversaire.</p>
            <button className={btn('primary', 'lg')} onClick={() => finish({ title: 'Partie terminée', text: 'Vous avez abandonné. Victoire de votre adversaire · 0–1' })}>
              Confirmer l’abandon
            </button>
            <button className={btn('secondary', 'lg')} onClick={() => setDialog(null)}>
              Annuler
            </button>
          </Dialog>

          <Dialog open={dialog === 'nulle'} onClose={() => setDialog(null)} title="Proposer la nulle ?">
            <p>{opponent.name} recevra votre proposition et pourra l’accepter ou la refuser.</p>
            {/* TODO: the stub opponent always accepts; the real answer comes over WebSocket. */}
            <button className={btn('primary', 'lg')} onClick={() => finish({ title: 'Partie nulle', text: `${opponent.name} a accepté la nulle. ½–½` })}>
              Envoyer la proposition
            </button>
            <button className={btn('secondary', 'lg')} onClick={() => setDialog(null)}>
              Annuler
            </button>
          </Dialog>

          <Dialog open={dialog === 'fin'} onClose={() => setDialog(null)} title={end?.title ?? ''}>
            <p>{end?.text}</p>
            <button className={btn('primary', 'lg')} onClick={() => navigate('/lobby')}>
              Retour au lobby
            </button>
            <button className={btn('secondary', 'lg')} onClick={() => setDialog(null)}>
              Revoir la partie
            </button>
          </Dialog>
        </>
      )}
    </AppShell>
  )
}

