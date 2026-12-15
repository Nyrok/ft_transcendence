import type { ReactNode } from 'react'
import { Signal, SignalHigh, SignalLow, SignalMedium, SignalZero, type LucideIcon } from 'lucide-react'
import { Avatar, Elo, Spinner } from './ui'

/** The playing screen: board in the middle, a full-height panel on the right. */
export function Table({ board, panel, corner }: { board: ReactNode; panel: ReactNode; /** Top-left of the playing area on wide screens. */ corner?: ReactNode }) {
  return (
    <div className="relative lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_21rem]">
      {corner && <div className="absolute left-3 top-3 max-lg:hidden">{corner}</div>}
      {/* The board is as large as the viewport height allows: seats and status take ~9rem. */}
      <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-9rem))] px-3 py-2 lg:self-center">{board}</div>
      <aside className="flex min-h-0 flex-col border-line bg-panel max-lg:border-t lg:border-l">{panel}</aside>
    </div>
  )
}

/** Connection quality: signal bars and the round trip to the server in ms. `ping` is null until measured. */
export function Connection({ ping, offline, className = '' }: { ping: number | null; offline: boolean; className?: string }) {
  if (offline) ping = null
  else if (ping === null) return null
  const Bars = ping === null ? SignalZero : ping < 80 ? Signal : ping < 160 ? SignalHigh : ping < 320 ? SignalMedium : SignalLow
  return (
    <span role="status" className={`flex items-center gap-1.5 text-xs font-medium ${ping === null ? 'text-danger' : ping < 320 ? 'text-mute' : 'text-accent'} ${className}`}>
      {ping === null ? <Spinner className="size-3.5" /> : <Bars className={`size-4 ${ping < 160 ? 'text-ok' : ''}`} />}
      {ping === null ? 'Reconnexion…' : `${ping} ms`}
    </span>
  )
}

/**
 * Evaluation bar: the white share grows as White gets ahead. `cp` is in centipawns for White,
 * `mate` is the side that mates, `delivered` when the mate is already on the board. White sits at the bottom unless the board is flipped.
 */
export function EvalBar({ cp, mate, delivered = false, flipped = false }: { cp: number; mate?: 'w' | 'b' | null; delivered?: boolean; flipped?: boolean }) {
  // 50 % at equality, about 75 % with three pawns up, never quite full without a mate.
  const white = mate ? (mate === 'w' ? 100 : 0) : 50 + 45 * Math.tanh(cp / 400)
  const ahead = mate ?? (cp >= 0 ? 'w' : 'b')
  // The search only sees a mate one move ahead, hence M1.
  const label = mate ? (delivered ? '#' : 'M1') : (Math.abs(cp) / 100).toFixed(1)
  const whiteDown = !flipped
  return (
    <div
      role="img"
      aria-label={mate ? `Mat pour les ${mate === 'w' ? 'Blancs' : 'Noirs'}` : `Évaluation : ${cp >= 0 ? '+' : '-'}${label} pour les ${cp >= 0 ? 'Blancs' : 'Noirs'}`}
      className={`relative flex w-5 shrink-0 overflow-hidden rounded-sm bg-[#3a3a3a] text-[9px] font-bold ${whiteDown ? 'flex-col-reverse' : 'flex-col'}`}
    >
      <div className="bg-[#f1efea] transition-[height] duration-500 ease-out motion-reduce:transition-none" style={{ height: `${white}%` }} />
      <span className={`absolute inset-x-0 text-center ${(ahead === 'w') === whiteDown ? 'bottom-1' : 'top-1'} ${ahead === 'w' ? 'text-ink' : 'text-paper'}`}>{label}</span>
    </div>
  )
}

/** A player's line above or below the board: name, rating, clock, and what they are saying if anything. */
export function Seat({ name, elo, avatar, crown, waiting, says, clock, running = false, low = false }: { name: string; elo?: number | null; /** Picture URL, or null for the default character. Left out: no picture at all. */ avatar?: string | null; crown?: boolean; /** Nobody in this seat yet. */ waiting?: boolean; says?: string; clock?: string; running?: boolean; low?: boolean }) {
  return (
    <div className="flex min-h-11 items-center gap-2 py-1">
      {avatar !== undefined && <Avatar name={name} src={avatar} size="sm" />}
      {waiting && <Spinner className="size-4 text-mute" />}
      <span className={`shrink-0 truncate font-semibold ${waiting ? 'text-mute' : ''}`}>{name}</span>
      {elo != null && <Elo value={elo} crown={crown} className="text-xs" />}
      {says && (
        // Speech bubble, tail pointing back at the speaker. No room for it on a phone: the panel shows the same line.
        <p className="relative ml-2 min-w-0 rounded-lg bg-raised max-sm:hidden px-2.5 py-1.5 text-xs font-medium leading-snug before:absolute before:-left-1.5 before:top-1/2 before:-translate-y-1/2 before:border-y-[5px] before:border-r-[6px] before:border-y-transparent before:border-r-raised">
          {says}
        </p>
      )}
      {clock && (
        <span
          aria-label={`Pendule ${name}`}
          className={`ml-auto shrink-0 pl-2 text-xl font-semibold ${running ? 'text-paper shadow-[0_2px_0_var(--color-accent)]' : 'text-mute'} ${low && running ? '!text-danger' : ''}`}
        >
          {clock}
        </span>
      )}
    </div>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; icon: LucideIcon }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex shrink-0 gap-5 border-b border-line px-4">
      {tabs.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 pt-3.5 font-medium ${value === id ? 'border-accent text-paper' : 'border-transparent text-mute hover:text-paper'}`}
        >
          <Icon className="size-4" />
          {label}
        </button>
      ))}
    </div>
  )
}

/** Segmented choice, e.g. the time control. */
export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string; sub?: string; icon?: LucideIcon }[]; value: T; onChange: (id: T) => void }) {
  return (
    <fieldset className="grid auto-cols-fr grid-flow-col overflow-hidden rounded border border-line">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label
          key={o.id}
          className={`cursor-pointer border-l border-line py-2 text-center font-semibold first:border-l-0 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-accent ${
            value === o.id ? 'bg-raised text-paper' : 'text-mute hover:text-paper'
          }`}
        >
          <input type="radio" name={label} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
          {o.label}
          {o.sub && (
            <span className="flex items-center justify-center gap-1 text-xs font-normal text-mute">
              {o.icon && <o.icon className="size-3" />}
              {o.sub}
            </span>
          )}
        </label>
      ))}
    </fieldset>
  )
}
