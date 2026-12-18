import { Link, useNavigate } from 'react-router-dom'
import type { Move } from 'chess.js'
import { RotateCcw, Undo2 } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import type { Remark } from '../coach/remarks'
import { verdict } from '../coach/verdict'
import type { Review } from '../review/classify'
import { estimateElo } from '../review/estimateElo'
import { btn } from '../ui/button'
import { Spinner } from '../ui/Spinner'
import { RatingTable } from './RatingTable'
import type { End, Session } from './session'
import { WorstMoves } from './WorstMoves'

type Props = { session: Session; end: End; history: Move[]; reviews: Review[]; remarks: Remark[]; onGoTo: (ply: number) => void }

export function Summary({ session, end, history, reviews, remarks, onGoTo }: Props) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { mode, me, match, exit } = session
  const coached = mode === 'ia'
  const analysed = reviews.length >= history.length
  const estimate = mode === 'watch' ? null : estimateElo(reviews.filter((_, i) => history[i].color === me))
  const coachVerdict = coached && verdict(end.result ?? 'draw', estimate, user?.elo ?? null)

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-4">
        <p className="text-xs text-mute">
          {end.title} · {end.text}
        </p>
        {session.saveFailed && (
          <p role="alert" className="mt-2 text-xs text-danger">
            Partie non enregistrée dans vos statistiques.
          </p>
        )}
        {!analysed && (
          <p className="mt-3 flex items-center gap-2 text-mute">
            <Spinner />
            Analyse des coups… {reviews.length}/{history.length}
          </p>
        )}
        {analysed && estimate !== null && <p className="mt-2 text-7xl font-extrabold leading-[0.9] tracking-tight">{estimate}</p>}
        {analysed && (estimate !== null || coachVerdict) && (
          <p className="mt-2 text-base font-medium leading-snug">
            {estimate !== null && 'ELO estimé de cette partie.'}
            {estimate !== null && coachVerdict && <br />}
            {coachVerdict}
          </p>
        )}
      </div>

      {analysed && (
        <>
          <WorstMoves history={history} reviews={reviews} player={me} onGoTo={onGoTo} remark={coached ? (ply) => remarks.find((r) => r.ply === ply)?.text : undefined} />
          {history.length > 0 && <RatingTable history={history} reviews={reviews} player={me} names={{ player: session.player.name, opponent: session.opponent.name }} />}
        </>
      )}

      <div className="flex gap-2 border-t border-line p-4">
        {mode !== 'watch' && !match && !session.challenge && (
          <button className={`${btn('primary')} flex-1`} onClick={() => navigate(0)}>
            <RotateCcw />
            {coached ? 'Revanche' : 'Rejouer'}
          </button>
        )}
        <Link to={exit} replace className={`${btn(match ? 'primary' : 'secondary')} flex-1`}>
          <Undo2 />
          {match ? 'Retour au tournoi' : 'Retour'}
        </Link>
      </div>
    </div>
  )
}
