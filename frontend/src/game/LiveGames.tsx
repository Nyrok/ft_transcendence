import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { usePolled } from '../api/usePolled'
import { cadenceLabel } from './cadences'

type LiveGame = { id: number; cadence: string; white: { pseudo: string }; black: { pseudo: string }; moves: number; watchers: number }

export function LiveGames() {
  const [games] = usePolled<LiveGame[]>('/api/games/live')
  return (
    <section aria-label="Parties en cours" className="mt-auto border-t border-line">
      <h2 className="flex items-center gap-2 px-4 pt-3 text-xs font-medium text-mute">
        <Eye className="size-3.5" />
        Parties en cours
      </h2>
      <ul className="max-h-48 overflow-y-auto pb-1">
        {games?.map((game) => (
          <li key={game.id}>
            <Link to={`/partie?mode=watch&game=${game.id}`} className="flex items-center gap-2 px-4 py-2 hover:bg-raised">
              <span className="min-w-0 flex-1 truncate font-medium">
                {game.white.pseudo} – {game.black.pseudo}
              </span>
              <span className="shrink-0 text-xs text-mute">{cadenceLabel(game.cadence)}</span>
            </Link>
          </li>
        ))}
        {games?.length === 0 && <li className="px-4 py-2 text-mute">Aucune partie en cours.</li>}
      </ul>
    </section>
  )
}
