import { Link, useParams } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { usePolled } from '../api/usePolled'
import { AppShell } from '../layout/AppShell'
import { PageTitle } from '../layout/PageTitle'
import { btn } from '../ui/button'
import { Loading } from '../ui/Spinner'
import { Bracket } from './Bracket'
import { Facts } from './Facts'
import { Registration } from './Registration'
import type { Detail } from './tournament'

export function TournamentPage() {
  const { id } = useParams()
  const [tournament, setTournament] = usePolled<Detail>(`/api/tournaments/detail?id=${id}`)

  if (tournament === undefined)
    return (
      <AppShell>
        <Loading />
      </AppShell>
    )
  if (tournament === null)
    return (
      <AppShell>
        <PageTitle title="Tournoi introuvable" />
        <Link to="/tournois" className={`${btn('secondary')} mt-5`}>
          Voir les tournois
        </Link>
      </AppShell>
    )

  return (
    <AppShell>
      <PageTitle title={tournament.name} />
      <div className="border-b border-line pb-4 pt-3">
        <Facts {...tournament} players={tournament.players.length} />
      </div>
      {tournament.winner && (
        <p className="mt-5 flex items-center gap-3 rounded-md bg-panel px-4 py-3.5 text-base">
          <Trophy className="size-6 shrink-0 text-accent" />
          <span>
            <b className="font-semibold">{tournament.winner}</b> remporte le tournoi.
          </span>
        </p>
      )}
      {tournament.status === 'open' ? <Registration tournament={tournament} onChange={setTournament} /> : <Bracket tournament={tournament} />}
    </AppShell>
  )
}
