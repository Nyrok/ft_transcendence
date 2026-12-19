import type { ReactNode } from 'react'
import { Avatar } from '../ui/Avatar'
import { Elo } from '../ui/Elo'
import { Spinner } from '../ui/Spinner'
import type { SeatInfo } from './session'

type Props = SeatInfo & { crown?: boolean; waiting?: boolean; says?: string; face?: ReactNode; clock?: string; running?: boolean; low?: boolean }

const bubble = 'relative ml-2 min-w-0 rounded-lg bg-raised px-2.5 py-1.5 text-xs font-medium leading-snug max-sm:hidden'
const tail = 'before:absolute before:-left-1.5 before:top-1/2 before:-translate-y-1/2 before:border-y-[5px] before:border-r-[6px] before:border-y-transparent before:border-r-raised'

export function Seat({ name, elo, avatar, crown, waiting, says, face, clock, running = false, low = false }: Props) {
  return (
    <div className="flex min-h-11 items-center gap-2 py-1">
      {face ?? (avatar !== undefined && <Avatar name={name} src={avatar} size="sm" />)}
      {waiting && <Spinner className="size-4 text-mute" />}
      <span className={`shrink-0 truncate font-semibold ${waiting ? 'text-mute' : ''}`}>{name}</span>
      {elo != null && <Elo value={elo} crown={crown} className="text-xs" />}
      {says && <p className={`${bubble} ${tail}`}>{says}</p>}
      {clock && (
        <span aria-label={`Pendule ${name}`} className={`ml-auto shrink-0 pl-2 text-xl font-semibold ${running ? (low ? 'text-danger' : 'text-paper') : 'text-mute'} ${running ? 'shadow-[0_2px_0_var(--color-accent)]' : ''}`}>
          {clock}
        </span>
      )}
    </div>
  )
}
