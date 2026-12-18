import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { formatShortDate, type ActivityPoint, type AnalyticsScope } from '../services/dataService'

const W = 560
const H = 200
const PAD = { top: 14, right: 14, bottom: 26, left: 32 }

export function ActivityBarChart({ series, scope }: { series: ActivityPoint[]; scope: AnalyticsScope }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const visible = series.slice(-24)

  if (visible.length === 0) {
    return (
      <section className="rounded-md border border-line bg-panel p-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <BarChart3 className="size-4 text-accent" />
          Activité quotidienne
        </h2>
        <p className="grid h-44 place-items-center text-xs text-mute">Aucune activité sur cette période.</p>
      </section>
    )
  }

  const maxTotal = Math.max(1, ...visible.map((p) => p.total))
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const step = plotW / visible.length
  const barW = Math.min(28, Math.max(6, step * 0.68))
  const active = hovered !== null ? visible[hovered] : visible[visible.length - 1]

  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <BarChart3 className="size-4 text-accent" />
          Activité quotidienne
        </h2>
        {active && (
          <div className="flex items-center gap-2 text-xs text-mute">
            <span className="font-semibold text-paper">{formatShortDate(active.bucket)}</span>
            <span>· {active.total} parties</span>
            <span className="text-ok">{active.wins}{scope === 'platform' ? 'B' : 'V'}</span>
            <span>{active.draws}N</span>
            <span className="text-danger">{active.losses}{scope === 'platform' ? 'No' : 'D'}</span>
          </div>
        )}
      </div>

      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Histogramme d'activité quotidienne" className="h-48 w-full min-w-80 select-none" onMouseLeave={() => setHovered(null)}>
          {[0, 0.5, 1].map((ratio, i) => {
            const val = Math.round(maxTotal * (1 - ratio))
            const y = PAD.top + ratio * plotH
            return (
              <g key={i}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="var(--color-line)" strokeDasharray="3 3" />
                <text x={PAD.left - 6} y={y + 3.5} textAnchor="end" className="fill-mute text-[10px]">
                  {val}
                </text>
              </g>
            )
          })}

          {visible.map((bucket, idx) => {
            const x = PAD.left + idx * step + (step - barW) / 2
            const scale = plotH / maxTotal
            const winH = bucket.wins * scale
            const drawH = bucket.draws * scale
            const lossH = bucket.losses * scale
            const base = PAD.top + plotH
            const isActive = hovered === idx

            return (
              <g key={bucket.bucket} className="cursor-pointer" onMouseEnter={() => setHovered(idx)} onClick={() => setHovered(idx)}>
                <rect x={PAD.left + idx * step} y={PAD.top} width={step} height={plotH} fill={isActive ? 'var(--color-raised)' : 'transparent'} opacity="0.5" />
                {lossH > 0 && <rect x={x} y={base - lossH} width={barW} height={lossH} fill="var(--color-danger)" rx="1" />}
                {drawH > 0 && <rect x={x} y={base - lossH - drawH} width={barW} height={drawH} fill="var(--color-mute)" rx="1" />}
                {winH > 0 && <rect x={x} y={base - lossH - drawH - winH} width={barW} height={winH} fill="var(--color-ok)" rx="1" />}
                <title>{`${formatShortDate(bucket.bucket)} : ${bucket.total} parties (${bucket.wins}V, ${bucket.draws}N, ${bucket.losses}D)`}</title>
              </g>
            )
          })}

          <text x={PAD.left} y={H - 6} textAnchor="start" className="fill-mute text-[10px]">
            {formatShortDate(visible[0].bucket)}
          </text>
          {visible.length > 1 && (
            <text x={W - PAD.right} y={H - 6} textAnchor="end" className="fill-mute text-[10px]">
              {formatShortDate(visible[visible.length - 1].bucket)}
            </text>
          )}
        </svg>
      </div>
    </section>
  )
}
