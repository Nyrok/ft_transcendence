import { Link } from 'react-router-dom'
import { ChevronRight, Crown } from 'lucide-react'
import { usePolled } from '../api/usePolled'
import { AppShell } from '../layout/AppShell'
import { PageTitle } from '../layout/PageTitle'
import { Loading } from '../ui/Spinner'
import { CreateForm } from './CreateForm'
import { Facts } from './Facts'
import type { Summary } from './tournament'

export function TournamentsPage() {
  const [tournaments] = usePolled<Summary[]>('/api/tournaments')

  return (
    <AppShell>
      <PageTitle title="Tournois" />
      {tournaments === undefined && <Loading />}
      <ul>
        {tournaments?.map((tournament) => (
          <li key={tournament.id}>
            <Link to={`/tournois/${tournament.id}`} className="flex items-center gap-3 border-b border-line py-3.5 hover:bg-raised/50">
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold">
                  {tournament.name}
                  {tournament.joined && <span className="ml-2 text-xs font-medium text-accent">inscrit</span>}
                </h2>
                <Facts {...tournament} />
              </div>
              {tournament.winner && (
                <span className="flex items-center gap-1.5 font-medium">
                  <Crown className="size-4 text-accent" />
                  {tournament.winner}
                </span>
              )}
              <ChevronRight className="size-4 shrink-0 text-mute" />
            </Link>
          </li>
        ))}
        {tournaments?.length === 0 && <li className="border-b border-line py-5 text-mute">Aucun tournoi pour l’instant.</li>}
      </ul>
      <CreateForm />
    </AppShell>
  )
}
