import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { findCadence, type Cadence } from './cadences'
import { GameScreen } from './GameScreen'
import type { Mode } from './session'
import { useCoachGame } from './useCoachGame'
import { useOnlineGame, type Known } from './useOnlineGame'
import { useWatchedGame } from './useWatchedGame'

// One component per kind of game: each calls its own hook and hands the session to the same screen.
function CoachGame({ cadence }: { cadence: Cadence }) {
  return <GameScreen session={useCoachGame(cadence)} />
}

function OnlineGame({ cadence, known, exit }: { cadence: Cadence; known: Known; exit: string }) {
  return <GameScreen session={useOnlineGame(cadence, known, exit)} />
}

function WatchedGame({ gameId }: { gameId: number }) {
  return <GameScreen session={useWatchedGame(gameId)} />
}

export function GamePage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const mode = (params.get('mode') ?? 'online') as Mode
  const cadence = findCadence(params.get('cadence'))
  const known = { match: Number(params.get('match')) || null, challenge: Number(params.get('challenge')) || null }
  const [tournament, friend] = [params.get('tournoi'), params.get('avec')]
  const exit = tournament ? `/tournois/${tournament}` : friend ? `/messages/${encodeURIComponent(friend)}` : '/jouer'

  if (mode === 'ia') return <CoachGame cadence={cadence} />
  if (!user) return <Navigate to="/connexion" replace />
  if (mode === 'watch') return <WatchedGame gameId={Number(params.get('game'))} />
  return <OnlineGame cadence={cadence} known={known} exit={exit} />
}
