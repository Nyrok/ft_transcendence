import { History } from 'lucide-react'
import type { GameRecord } from '../auth/user'
import { cadenceLabel } from '../game/cadences'
import { resultLabel } from '../game/labels'
import { PlayerLink } from '../ui/PlayerLink'

const color = { win: 'text-ok', loss: 'text-danger', draw: 'text-mute' }
// The server sends UTC as "YYYY-MM-DD HH:MM:SS".
const day = (date: string) => new Date(date.replace(' ', 'T') + 'Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

export function GameHistory({ games, empty = 'Vous n’avez pas encore joué de partie classée.' }: { games: GameRecord[]; empty?: string }) {
  return (
    <section aria-labelledby="history" className="border-b border-line py-6">
      <h2 id="history" className="flex items-center gap-2 font-semibold">
        <History className="size-4 text-mute" />
        Dernières parties
      </h2>
      <ul className="mt-2">
        {games.map((game) => (
          <li key={game.id} className="flex items-center gap-3 border-t border-line py-2 first:border-t-0">
            <span className={`w-16 font-medium ${color[game.result]}`}>{resultLabel[game.result]}</span>
            <span className="min-w-0 flex-1 truncate">
              <PlayerLink pseudo={game.opponent} /> <span className="text-mute">· {cadenceLabel(game.cadence)}</span>
            </span>
            <span className="text-xs text-mute max-sm:hidden">{day(game.date)}</span>
            <span className="w-10 text-right font-semibold">{game.delta > 0 ? `+${game.delta}` : game.delta}</span>
          </li>
        ))}
        {games.length === 0 && <li className="text-mute">{empty}</li>}
      </ul>
    </section>
  )
}
