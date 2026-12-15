import { Crown } from 'lucide-react'

export const gold = 'bg-gradient-to-b from-[#f9e29a] via-accent to-[#b8801c] bg-clip-text text-transparent'

export function Elo({ value, crown = false, className = '' }: { value: number; crown?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.25em] whitespace-nowrap font-bold ${className}`} title="Classement ELO">
      {crown && <Crown className="size-[1.05em] shrink-0 text-accent" />}
      <span className={gold}>{value}</span>
      <span className="text-[0.7em] font-semibold tracking-wide text-accent/70">ELO</span>
    </span>
  )
}
