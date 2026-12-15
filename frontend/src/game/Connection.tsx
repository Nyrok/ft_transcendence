import { Signal, SignalHigh, SignalLow, SignalMedium } from 'lucide-react'
import { Spinner } from '../ui/Spinner'

const GOOD_MS = 80
const FAIR_MS = 160
const SLOW_MS = 320

export function Connection({ ping, offline, className = '' }: { ping: number | null; offline: boolean; className?: string }) {
  if (offline)
    return (
      <span role="status" className={`flex items-center gap-1.5 text-xs font-medium text-danger ${className}`}>
        <Spinner className="size-3.5" />
        Reconnexion…
      </span>
    )
  if (ping === null) return null
  const Bars = ping < GOOD_MS ? Signal : ping < FAIR_MS ? SignalHigh : ping < SLOW_MS ? SignalMedium : SignalLow
  return (
    <span role="status" className={`flex items-center gap-1.5 text-xs font-medium ${ping < SLOW_MS ? 'text-mute' : 'text-accent'} ${className}`}>
      <Bars className={`size-4 ${ping < FAIR_MS ? 'text-ok' : ''}`} />
      {ping} ms
    </span>
  )
}
