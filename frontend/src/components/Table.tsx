import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Avatar } from './ui'

/** The playing screen: board in the middle, a full-height panel on the right. */
export function Table({ board, panel }: { board: ReactNode; panel: ReactNode }) {
  return (
    <div className="lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_21rem]">
      {/* The board is as large as the viewport height allows: seats and status take ~9rem. */}
      <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-9rem))] px-3 py-2 lg:self-center">{board}</div>
      <aside className="flex min-h-0 flex-col border-line bg-panel max-lg:border-t lg:border-l">{panel}</aside>
    </div>
  )
}

/** A player's line above or below the board: name, rating, clock, and what they are saying if anything. */
export function Seat({ name, elo, avatar, says, clock, running = false, low = false }: { name: string; elo?: number | null; /** Picture URL, or null for the default character. Left out: no picture at all. */ avatar?: string | null; says?: string; clock?: string; running?: boolean; low?: boolean }) {
  return (
    <div className="flex min-h-11 items-center gap-2 py-1">
      {avatar !== undefined && <Avatar name={name} src={avatar} size="sm" />}
      <span className="shrink-0 truncate font-semibold">{name}</span>
      {elo != null && <span className="text-xs text-mute">{elo.toLocaleString('fr-FR')}</span>}
      {says && (
        // Speech bubble, tail pointing back at the speaker.
        <p className="relative ml-2 min-w-0 rounded-lg bg-raised px-2.5 py-1.5 text-xs font-medium leading-snug before:absolute before:-left-1.5 before:top-1/2 before:-translate-y-1/2 before:border-y-[5px] before:border-r-[6px] before:border-y-transparent before:border-r-raised">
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
