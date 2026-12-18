import { useState } from 'react'
import { PieChart } from 'lucide-react'
import type { AnalyticsScope, GameOutcome } from '../services/dataService'

const R = 56
const CIRCUMFERENCE = 2 * Math.PI * R

export function OutcomeDonutChart({
  breakdown,
  scope,
  activeResult,
  onSelectResult,
}: {
  breakdown: { wins: number; draws: number; losses: number }
  scope: AnalyticsScope
  activeResult: '' | GameOutcome
  onSelectResult: (result: '' | GameOutcome) => void
}) {
  const [hovered, setHovered] = useState<GameOutcome | null>(null)
  const total = breakdown.wins + breakdown.draws + breakdown.losses

  const slices: { id: GameOutcome; label: string; count: number; color: string; dot: string }[] = [
    { id: 'win', label: scope === 'platform' ? 'Victoires Blancs' : 'Victoires', count: breakdown.wins, color: 'var(--color-ok)', dot: 'bg-ok' },
    { id: 'draw', label: 'Nulles', count: breakdown.draws, color: 'var(--color-mute)', dot: 'bg-mute' },
    { id: 'loss', label: scope === 'platform' ? 'Victoires Noirs' : 'Défaites', count: breakdown.losses, color: 'var(--color-danger)', dot: 'bg-danger' },
  ]

  let offset = 0
  const segments = slices.map((slice) => {
    const ratio = total ? slice.count / total : 0
    const length = ratio * CIRCUMFERENCE
    const dashOffset = -offset
    offset += length
    return { ...slice, ratio, length, dashOffset, pct: Math.round(ratio * 100) }
  })

  const focused = segments.find((s) => s.id === (hovered ?? activeResult)) ?? segments[0]

  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <PieChart className="size-4 text-accent" />
        Répartition des résultats
      </h2>

      {total === 0 ? (
        <p className="grid h-48 place-items-center text-xs text-mute">Aucune partie enregistrée.</p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-around gap-4">
          <svg viewBox="0 0 160 160" role="img" aria-label="Graphique circulaire des résultats" className="size-44 shrink-0">
            <circle cx="80" cy="80" r={R} fill="none" stroke="var(--color-raised)" strokeWidth="20" />
            <g transform="rotate(-90 80 80)">
              {segments.map(
                (seg) =>
                  seg.count > 0 && (
                    <circle
                      key={seg.id}
                      cx="80"
                      cy="80"
                      r={R}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={hovered === seg.id || activeResult === seg.id ? 24 : 20}
                      strokeDasharray={`${seg.length} ${CIRCUMFERENCE - seg.length}`}
                      strokeDashoffset={seg.dashOffset}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHovered(seg.id)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => onSelectResult(activeResult === seg.id ? '' : seg.id)}
                    >
                      <title>{`${seg.label} : ${seg.count} (${seg.pct} %)`}</title>
                    </circle>
                  ),
              )}
            </g>
            <text x="80" y="76" textAnchor="middle" className="fill-paper text-2xl font-extrabold">
              {focused.pct}%
            </text>
            <text x="80" y="94" textAnchor="middle" className="fill-mute text-[10px]">
              {focused.label}
            </text>
          </svg>

          <ul className="grid min-w-40 flex-1 gap-2">
            {segments.map((seg) => {
              const selected = activeResult === seg.id
              return (
                <li key={seg.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHovered(seg.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectResult(selected ? '' : seg.id)}
                    className={`flex w-full items-center gap-2.5 rounded border px-3 py-2 text-left text-xs transition ${
                      selected ? 'border-accent bg-raised text-paper' : 'border-line hover:bg-raised'
                    }`}
                  >
                    <span className={`size-2.5 shrink-0 rounded-full ${seg.dot}`} />
                    <span className="flex-1 font-medium">{seg.label}</span>
                    <span className="font-bold text-paper">{seg.count}</span>
                    <span className="w-9 text-right text-mute">{seg.pct}%</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
