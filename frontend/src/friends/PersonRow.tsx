import type { ReactNode } from 'react'
import { Avatar } from '../ui/Avatar'
import { Elo } from '../ui/Elo'
import { PlayerLink } from '../ui/PlayerLink'
import type { Person } from './friend'

export function PersonRow({ person, showElo = true, children }: { person: Person; showElo?: boolean; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 border-b border-line py-2.5">
      <Avatar name={person.pseudo} src={person.avatar} size="sm" />
      <span className="min-w-0 flex-1 truncate font-medium">
        <PlayerLink pseudo={person.pseudo} /> {showElo && <Elo value={person.elo} className="ml-1.5 text-xs" />}
      </span>
      {children}
    </li>
  )
}
