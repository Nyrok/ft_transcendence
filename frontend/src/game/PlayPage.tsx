import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Chess } from 'chess.js'
import { Bot, Eye, Globe, LogIn, Play, Search, UserPlus } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { Board } from '../board/Board'
import { coach } from '../coach/coach'
import { AppShell } from '../layout/AppShell'
import { btn } from '../ui/button'
import { Segmented } from '../ui/Segmented'
import { Tabs } from '../ui/Tabs'
import { DEFAULT_CADENCE, cadenceOptions, findCadence, type CadenceId } from './cadences'
import { clockText } from './clockText'
import { liveGame } from './liveGame'
import { Seat } from './Seat'
import { Table } from './Table'

type Mode = 'online' | 'ia'

const tabs = [
  { id: 'online' as const, label: 'En ligne', icon: Globe },
  { id: 'ia' as const, label: 'IA', icon: Bot },
]

export function PlayPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>(user ? 'online' : 'ia')
  const [cadenceId, setCadence] = useState<CadenceId>(DEFAULT_CADENCE)
  const game = useMemo(() => new Chess(), [])
  const clock = clockText(findCadence(cadenceId).minutes * 60)
  const needsAccount = mode === 'online' && !user

  return (
    <AppShell wide>
      <Table
        board={
          <>
            {mode === 'ia' ? <Seat name={coach.name} elo={null} avatar={coach.avatar} clock={clock} /> : <Seat name="Adversaire à trouver" elo={null} clock={clock} />}
            <Board game={game} />
            {user ? <Seat name={user.pseudo} elo={user.elo} avatar={user.avatar} clock={clock} /> : <Seat name="Invité" elo={null} clock={clock} />}
          </>
        }
        panel={
          <>
            <Tabs tabs={tabs} value={mode} onChange={setMode} />
            {mode === 'ia' && (
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <img src={coach.avatar} alt="" className="size-14 shrink-0 rounded-full object-cover" />
                <div>
                  <p className="font-semibold">{coach.name}</p>
                  <p className="text-mute">{coach.about}</p>
                </div>
              </div>
            )}
            <div className="grid gap-3 p-4">
              <Segmented label="Cadence" value={cadenceId} onChange={setCadence} options={cadenceOptions} />
              {needsAccount ? (
                <>
                  <p className="text-mute">Il faut un compte pour jouer en ligne.</p>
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
                <button className={btn('primary', 'lg')} onClick={() => navigate(`/partie?mode=${mode}&cadence=${cadenceId}`)}>
                  {mode === 'ia' ? <Play /> : <Search />}
                  {mode === 'ia' ? 'Jouer' : 'Chercher un adversaire'}
                </button>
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
