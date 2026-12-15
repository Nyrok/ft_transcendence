import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Chess } from 'chess.js'
import { Bot, Eye, Flame, Globe, LogIn, Play as PlayIcon, Search, Timer, UserPlus, Zap } from 'lucide-react'
import AppShell from '../components/AppShell'
import Board from '../components/Board'
import { Seat, Segmented, Table, Tabs } from '../components/Table'
import { btn } from '../components/ui'
import { useAuth } from '../lib/auth'
import { cadences, coach, liveGame } from '../lib/data'

type Mode = 'online' | 'ia'
const CADENCE_ICON = { bullet: Zap, blitz: Flame, rapide: Timer }

/** The board and the game setup. Guests can play the AI; online games need an account. */
export default function Play() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>(user ? 'online' : 'ia')
  const [cadenceId, setCadence] = useState<(typeof cadences)[number]['id']>('rapide')
  const game = useMemo(() => new Chess(), [])
  const cadence = cadences.find((c) => c.id === cadenceId)!
  const clock = `${String(cadence.minutes).padStart(2, '0')}:00`

  return (
    <AppShell wide>
      <Table
        board={
          <>
            {mode === 'ia' ? <Seat name={coach.name} avatar={coach.avatar} clock={clock} /> : <Seat name="Adversaire à trouver" clock={clock} />}
            <Board game={game} />
            {user ? <Seat name={user.pseudo} elo={user.elo} avatar={user.avatar} clock={clock} /> : <Seat name="Invité" clock={clock} />}
          </>
        }
        panel={
          <>
            <Tabs
              value={mode}
              onChange={setMode}
              tabs={[
                { id: 'online', label: 'En ligne', icon: Globe },
                { id: 'ia', label: 'IA', icon: Bot },
              ]}
            />
            {mode === 'ia' && (
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <img src={coach.avatar} alt="" className="size-14 shrink-0 rounded object-cover" />
                <div>
                  <p className="font-semibold">
                    {coach.name}
                  </p>
                  <p className="text-mute">{coach.about}</p>
                </div>
              </div>
            )}
            <div className="grid gap-3 p-4">
              <Segmented label="Cadence" value={cadenceId} onChange={setCadence} options={cadences.map((c) => ({ id: c.id, label: `${c.minutes} min${c.inc ? ` + ${c.inc} s` : ''}`, sub: c.name, icon: CADENCE_ICON[c.id] }))} />
              {mode === 'online' && !user ? (
                <>
                  <p className="text-mute">Les parties en ligne sont classées, il faut un compte pour en jouer une.</p>
                  <Link to="/inscription" className={btn('primary', 'lg')}>
                    <UserPlus />
                    Créer un compte
                  </Link>
                  <Link to="/connexion" className={btn('secondary', 'lg')}>
                    <LogIn />
                    Se connecter
                  </Link>
                </>
              ) : (
                <>
                  <button
                    className={btn('primary', 'lg')}
                    onClick={() => navigate(mode === 'ia' ? `/partie?mode=ia&cadence=${cadenceId}` : `/partie?mode=online&cadence=${cadenceId}`)}
                  >
                    {mode === 'ia' ? <PlayIcon /> : <Search />}
                    {mode === 'ia' ? 'Jouer' : 'Chercher un adversaire'}
                  </button>
                  <p className="text-xs text-mute">{mode === 'ia' ? 'Cette partie n’est pas classée.' : 'Cette partie est classée : votre ELO change selon le résultat.'}</p>
                </>
              )}
            </div>
            {user && (
              <Link to="/partie?mode=direct" className="mt-auto flex items-center gap-2.5 border-t border-line px-4 py-3 text-mute hover:bg-raised hover:text-paper">
                <Eye className="size-4 shrink-0" />
                <span>
                  Regarder {liveGame.white.name} – {liveGame.black.name}
                </span>
                <span className="ml-auto text-xs">démo</span>
              </Link>
            )}
          </>
        }
      />
    </AppShell>
  )
}
