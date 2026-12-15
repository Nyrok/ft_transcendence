import { Timer, Users } from 'lucide-react'
import { cadenceLabel, cadences } from '../game/cadences'
import { statusLabel, type TournamentStatus } from './tournament'

type Props = { cadence: string; size: number; status: TournamentStatus; players: number }

export function Facts({ cadence, size, status, players }: Props) {
  const Icon = cadences.find((c) => c.id === cadence)?.icon ?? Timer
  return (
    <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-mute">
      <li className="flex items-center gap-1.5">
        <Icon className="size-3.5" />
        {cadenceLabel(cadence)}
      </li>
      <li className="flex items-center gap-1.5">
        <Users className="size-3.5" />
        {players}/{size} joueurs
      </li>
      <li className={status === 'running' ? 'text-accent' : ''}>{statusLabel[status]}</li>
    </ul>
  )
}
