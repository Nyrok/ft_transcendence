import { History } from 'lucide-react'
import { cadenceLabel } from '../../game/cadences'
import { reasonLabel, resultLabel } from '../../game/labels'
import { PlayerLink } from '../../ui/PlayerLink'
import { formatShortDate, type AnalyticsScope, type UnifiedGame } from '../services/dataService'

const sourceLabel = { ranked: 'Classée', ai: 'IA', imported: 'Importée' }
const resultTone = { win: 'text-ok', loss: 'text-danger', draw: 'text-mute' }

export function RecentGamesTable({ games, scope }: { games: UnifiedGame[]; scope: AnalyticsScope }) {
  return (
    <section className="mt-4 rounded-md border border-line bg-panel p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <History className="size-4 text-accent" />
          Parties filtrées ({games.length})
        </h2>
      </div>

      {games.length === 0 ? (
        <p className="py-8 text-center text-xs text-mute">Aucune partie ne correspond aux filtres sélectionnés.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line text-mute">
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">{scope === 'platform' ? 'Match' : 'Adversaire'}</th>
                <th className="py-2 pr-3 font-medium">Source</th>
                <th className="py-2 pr-3 font-medium">Cadence</th>
                <th className="py-2 pr-3 font-medium">Résultat</th>
                <th className="py-2 pr-3 font-medium">Motif</th>
                <th className="py-2 pr-3 font-medium">Coups</th>
                <th className="py-2 text-right font-medium">Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {games.slice(0, 30).map((game) => (
                <tr key={`${game.source}-${game.id}`} className="hover:bg-raised/60">
                  <td className="whitespace-nowrap py-2 pr-3 text-mute">{formatShortDate(game.date)}</td>
                  <td className="max-w-48 truncate py-2 pr-3 font-medium">
                    {game.source === 'ranked' && scope === 'personal' ? (
                      <PlayerLink pseudo={game.opponent} />
                    ) : (
                      <span>{game.opponent}</span>
                    )}
                    {game.tags && <span className="ml-2 rounded bg-raised px-1.5 py-0.5 text-[10px] text-mute">{game.tags}</span>}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${game.source === 'ranked' ? 'bg-accent/15 text-accent' : 'bg-raised text-mute'}`}>
                      {sourceLabel[game.source]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-mute">{cadenceLabel(game.cadence)}</td>
                  <td className={`whitespace-nowrap py-2 pr-3 font-semibold ${resultTone[game.result]}`}>
                    {scope === 'platform'
                      ? game.result === 'win'
                        ? 'Blancs'
                        : game.result === 'loss'
                          ? 'Noirs'
                          : 'Nulle'
                      : resultLabel[game.result]}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-mute">{reasonLabel[game.reason] ?? game.reason}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-mute">{game.movesCount}</td>
                  <td className={`whitespace-nowrap py-2 text-right font-semibold ${game.delta > 0 ? 'text-ok' : game.delta < 0 ? 'text-danger' : 'text-mute'}`}>
                    {game.delta > 0 ? `+${game.delta}` : game.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
