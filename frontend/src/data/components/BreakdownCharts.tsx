import { Award, Flag, Gauge, Users } from 'lucide-react'
import { cadences, type CadenceId } from '../../game/cadences'
import { reasonLabel } from '../../game/labels'
import type { AnalyticsReport } from '../services/dataService'

const cadenceMeta = Object.fromEntries(cadences.map((c) => [c.id, c]))

export function BreakdownCharts({
  report,
  activeCadence,
  onSelectCadence,
}: {
  report: AnalyticsReport
  activeCadence: '' | CadenceId
  onSelectCadence: (cadence: '' | CadenceId) => void
}) {
  const maxCadenceGames = Math.max(1, ...report.byCadence.map((c) => c.games))

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <section className="rounded-md border border-line bg-panel p-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Gauge className="size-4 text-accent" />
          Performance par cadence
        </h2>
        <ul className="mt-3 grid gap-2.5">
          {report.byCadence.map((row) => {
            const meta = cadenceMeta[row.cadence]
            const Icon = meta?.icon
            const selected = activeCadence === row.cadence
            const totalW = (row.games / maxCadenceGames) * 100
            const winPct = row.games ? (row.wins / row.games) * 100 : 0
            const drawPct = row.games ? (row.draws / row.games) * 100 : 0
            const lossPct = row.games ? (row.losses / row.games) * 100 : 0
            return (
              <li key={row.cadence}>
                <button
                  type="button"
                  onClick={() => onSelectCadence(selected ? '' : row.cadence)}
                  className={`grid w-full gap-1.5 rounded border p-3 text-left transition ${
                    selected ? 'border-accent bg-raised' : 'border-line hover:bg-raised'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-paper">
                      {Icon && <Icon className="size-3.5 text-accent" />}
                      {meta?.name ?? row.cadence}
                    </span>
                    <span className="text-mute">
                      {row.games} parties · <b className="text-paper">{row.winRate} %</b> ·{' '}
                      <span className={row.netDelta > 0 ? 'text-ok' : row.netDelta < 0 ? 'text-danger' : 'text-mute'}>
                        {row.netDelta > 0 ? `+${row.netDelta}` : row.netDelta} ELO
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink">
                    <div className="flex h-full overflow-hidden rounded-full" style={{ width: `${totalW}%` }}>
                      <span className="bg-ok" style={{ width: `${winPct}%` }} />
                      <span className="bg-mute" style={{ width: `${drawPct}%` }} />
                      <span className="bg-danger" style={{ width: `${lossPct}%` }} />
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] text-mute">
                    <span>
                      {row.wins}V · {row.draws}N · {row.losses}D
                    </span>
                    <span>{row.avgMoves} coups moy.</span>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <div className="grid gap-4">
        {report.scope === 'personal' && report.byColor.length > 0 && (
          <section className="rounded-md border border-line bg-panel p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Award className="size-4 text-accent" />
              Blancs vs Noirs
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {report.byColor.map((item) => (
                <div key={item.color} className="rounded border border-line bg-ink/50 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <span className={`size-2.5 rounded-full border border-line ${item.color === 'w' ? 'bg-paper' : 'bg-ink'}`} />
                      {item.color === 'w' ? 'Blancs' : 'Noirs'}
                    </span>
                    <span className="font-bold text-accent">{item.winRate} %</span>
                  </div>
                  <p className="mt-1 text-xs text-mute">
                    {item.games} parties ({item.wins}V · {item.draws}N · {item.losses}D)
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-raised">
                    <div className="h-full bg-ok" style={{ width: `${item.winRate}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-md border border-line bg-panel p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <Flag className="size-4 text-accent" />
            Motifs de fin de partie
          </h2>
          {report.byReason.length === 0 ? (
            <p className="mt-3 text-xs text-mute">Aucune donnée disponible.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {report.byReason.map((item) => (
                <li key={item.reason} className="grid gap-1 text-xs">
                  <div className="flex justify-between">
                    <span>{reasonLabel[item.reason] ?? item.reason}</span>
                    <span className="text-mute">
                      <b className="text-paper">{item.count}</b> ({item.share} %)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${item.share}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {report.topOpponents.length > 0 && (
          <section className="rounded-md border border-line bg-panel p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Users className="size-4 text-accent" />
              {report.scope === 'platform' ? 'Joueurs les plus actifs' : 'Adversaires fréquents'}
            </h2>
            <ul className="mt-2 divide-y divide-line text-xs">
              {report.topOpponents.map((opp) => (
                <li key={opp.opponent} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate font-medium text-paper">{opp.opponent}</span>
                  <span className="shrink-0 text-mute">
                    {opp.games} p. · <span className="text-ok">{opp.wins}V</span> {opp.draws}N <span className="text-danger">{opp.losses}D</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
