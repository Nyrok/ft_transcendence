import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { cadenceLabel } from '../../game/cadences'
import { resultLabel } from '../../game/labels'
import { formatShortDate, type AnalyticsScope, type EloPoint } from '../services/dataService'

const W = 560
const H = 220
const PAD = { top: 18, right: 18, bottom: 28, left: 46 }

export function EloLineChart({ series, scope }: { series: EloPoint[]; scope: AnalyticsScope }) {
  const [hovered, setHovered] = useState<number | null>(null)

  const title = scope === 'platform' ? 'Parties cumulées sur la période' : 'Évolution ELO'

  if (series.length === 0) {
    return (
      <section className="rounded-md border border-line bg-panel p-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <TrendingUp className="size-4 text-accent" />
          {title}
        </h2>
        <p className="grid h-48 place-items-center text-center text-xs text-mute">
          {scope === 'personal' ? 'Aucune partie avec ELO dans la sélection (celles contre l’IA n’en ont pas).' : 'Aucune partie disponible pour tracer la courbe.'}
        </p>
      </section>
    )
  }

  const values = series.map((p) => p.elo)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const span = Math.max(10, rawMax - rawMin)
  const minY = Math.floor(rawMin - span * 0.12)
  const maxY = Math.ceil(rawMax + span * 0.12)
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom

  const xAt = (idx: number) => (series.length === 1 ? PAD.left + plotW / 2 : PAD.left + (idx / (series.length - 1)) * plotW)
  const yAt = (val: number) => PAD.top + ((maxY - val) / Math.max(1, maxY - minY)) * plotH

  const points = series.map((pt, i) => ({ x: xAt(i), y: yAt(pt.elo), pt }))
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PAD.top + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD.top + plotH).toFixed(1)} Z`

  const ticks = [0, 0.33, 0.66, 1].map((t) => Math.round(maxY - t * (maxY - minY)))
  const active = hovered !== null ? points[hovered] : points[points.length - 1]

  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <TrendingUp className="size-4 text-accent" />
          {title}
        </h2>
        {active && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
            <span className="font-semibold text-paper">{scope === 'platform' ? `#${active.pt.elo}` : `${active.pt.elo} ELO`}</span>
            {scope === 'personal' && (
              <span className={active.pt.delta > 0 ? 'text-ok' : active.pt.delta < 0 ? 'text-danger' : 'text-mute'}>
                ({active.pt.delta > 0 ? `+${active.pt.delta}` : active.pt.delta})
              </span>
            )}
            <span>· {active.pt.opponent}</span>
            <span>· {cadenceLabel(active.pt.cadence)}</span>
            <span>· {formatShortDate(active.pt.date)}</span>
          </div>
        )}
      </div>

      <div className="mt-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={title}
          className="h-52 w-full min-w-80 select-none"
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <linearGradient id="eloAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((val, i) => {
            const y = yAt(val)
            return (
              <g key={i}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="var(--color-line)" strokeDasharray="3 3" />
                <text x={PAD.left - 8} y={y + 3.5} textAnchor="end" className="fill-mute text-[10px]">
                  {val}
                </text>
              </g>
            )
          })}

          <path d={areaPath} fill="url(#eloAreaGrad)" />
          <path d={linePath} fill="none" stroke="var(--color-accent)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />

          {active && <line x1={active.x} x2={active.x} y1={PAD.top} y2={PAD.top + plotH} stroke="var(--color-accent)" strokeOpacity="0.35" strokeDasharray="3 3" />}

          {points.map((p, i) => {
            const isSelected = hovered === i || (hovered === null && i === points.length - 1)
            const dotColor = p.pt.result === 'win' ? 'var(--color-ok)' : p.pt.result === 'loss' ? 'var(--color-danger)' : 'var(--color-mute)'
            return (
              <g key={i} className="cursor-pointer" onMouseEnter={() => setHovered(i)} onClick={() => setHovered(i)}>
                <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 4.5 : points.length > 35 ? 2 : 3}
                  fill={isSelected ? 'var(--color-accent)' : dotColor}
                  stroke="var(--color-panel)"
                  strokeWidth="1.5"
                >
                  <title>{`${formatShortDate(p.pt.date)} — ${p.pt.opponent} (${resultLabel[p.pt.result]}): ${p.pt.elo}`}</title>
                </circle>
              </g>
            )
          })}

          <text x={PAD.left} y={H - 6} textAnchor="start" className="fill-mute text-[10px]">
            {formatShortDate(series[0].date)}
          </text>
          {series.length > 2 && (
            <text x={PAD.left + plotW / 2} y={H - 6} textAnchor="middle" className="fill-mute text-[10px]">
              {formatShortDate(series[Math.floor(series.length / 2)].date)}
            </text>
          )}
          {series.length > 1 && (
            <text x={W - PAD.right} y={H - 6} textAnchor="end" className="fill-mute text-[10px]">
              {formatShortDate(series[series.length - 1].date)}
            </text>
          )}
        </svg>
      </div>
    </section>
  )
}
