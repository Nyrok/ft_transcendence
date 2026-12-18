import { TrendingUp } from 'lucide-react'
import type { Progression as Level } from '../auth/user'

export function Progression({ level, xp, from, to }: Level) {
  const share = ((xp - from) / (to - from)) * 100
  return (
    <section aria-label="Progression" className="border-b border-line py-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <TrendingUp className="size-4 text-mute" />
          Niveau {level}
        </h2>
        <p className="text-xs text-mute">
          {xp} / {to} XP
        </p>
      </div>
      <div role="progressbar" aria-valuemin={from} aria-valuemax={to} aria-valuenow={xp} aria-label={`Progression vers le niveau ${level + 1}`} className="mt-3 h-2 overflow-hidden rounded-full bg-raised">
        <div className="h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${share}%` }} />
      </div>
    </section>
  )
}
