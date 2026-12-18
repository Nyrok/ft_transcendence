import { Avatar } from '../../ui/Avatar'
import { Elo } from '../../ui/Elo'
import { PresenceLabel } from '../../ui/Presence'
import { memberSince, type PlayerProfile } from '../services/playerService'

export function PlayerHeader({ player }: { player: PlayerProfile }) {
  return (
    <header className="flex items-center gap-4 border-b border-line pb-5">
      <Avatar name={player.pseudo} src={player.avatar} size="lg" />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-3xl font-extrabold leading-none tracking-tight">{player.pseudo}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Elo value={player.elo} className="text-sm" />
          <PresenceLabel status={player.status} />
          <span className="text-xs text-mute">Membre depuis {memberSince(player.since)}</span>
        </p>
      </div>
    </header>
  )
}
