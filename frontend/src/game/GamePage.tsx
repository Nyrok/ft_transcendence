import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { findCadence, type Cadence } from './cadences'
import { GameScreen } from './GameScreen'
import type { Mode } from './session'
import { useLocalGame } from './useLocalGame'
import { useOnlineGame } from './useOnlineGame'

function LocalGame({ mode, cadence }: { mode: 'ia' | 'direct'; cadence: Cadence }) {
  return <GameScreen session={useLocalGame(mode, cadence)} />
}

function OnlineGame({ cadence, match, exit }: { cadence: Cadence; match: number | null; exit: string }) {
  return <GameScreen session={useOnlineGame(cadence, match, exit)} />
}

export function GamePage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const mode = (params.get('mode') ?? 'online') as Mode
  const cadence = findCadence(params.get('cadence'))
  const match = Number(params.get('match')) || null
  const tournament = params.get('tournoi')

  // A guest may only play the coach.
  if (!user && mode !== 'ia') return <Navigate to="/connexion" replace />
  if (mode !== 'online') return <LocalGame mode={mode} cadence={cadence} />
  return <OnlineGame cadence={cadence} match={match} exit={tournament ? `/tournois/${tournament}` : '/jouer'} />
}
