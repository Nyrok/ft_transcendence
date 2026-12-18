import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { findCadence, type Cadence } from './cadences'
import { GameScreen } from './GameScreen'
import type { Mode } from './session'
import { useCoachGame } from './useCoachGame'
import { useOnlineGame } from './useOnlineGame'
import { useWatchedGame } from './useWatchedGame'

// One component per kind of game: each calls its own hook and hands the session to the same screen.
function CoachGame({ cadence }: { cadence: Cadence }) {
  return <GameScreen session={useCoachGame(cadence)} />
}

function OnlineGame({ cadence, match, exit }: { cadence: Cadence; match: number | null; exit: string }) {
  return <GameScreen session={useOnlineGame(cadence, match, exit)} />
}

function WatchedGame({ gameId }: { gameId: number }) {
  return <GameScreen session={useWatchedGame(gameId)} />
}

export function GamePage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const mode = (params.get('mode') ?? 'online') as Mode
  const cadence = findCadence(params.get('cadence'))
  const match = Number(params.get('match')) || null
  const tournament = params.get('tournoi')

  if (mode === 'ia') return <CoachGame cadence={cadence} />
  if (!user) return <Navigate to="/connexion" replace />
  if (mode === 'watch') return <WatchedGame gameId={Number(params.get('game'))} />
  return <OnlineGame cadence={cadence} match={match} exit={tournament ? `/tournois/${tournament}` : '/jouer'} />
}
