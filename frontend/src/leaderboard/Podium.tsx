import { Trophy } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { Elo } from '../ui/Elo'
import { PlayerLink } from '../ui/PlayerLink'
import type { Ranked } from './LeaderboardPage'
import { MEDALS, Rank } from './Rank'

const ORDER = [1, 0, 2] // second, first, third

export function Podium({ players, isMe }: { players: Ranked[]; isMe: (player: Ranked) => boolean }) {
  return (
    <ol className="mt-6 grid grid-cols-3 items-end gap-2">
      {ORDER.filter((index) => players[index]).map((index) => {
        const player = players[index]
        const first = index === 0
        return (
          <li key={player.pseudo} className={`relative grid min-w-0 justify-items-center gap-2 rounded-md bg-panel px-2 ${first ? 'py-8' : 'py-5'} ${isMe(player) ? 'ring-1 ring-accent' : ''}`}>
            <Trophy className="absolute right-2.5 top-2.5 size-4" style={{ color: MEDALS[index].color }} aria-label={`Trophée ${MEDALS[index].label}`} />
            <Rank rank={index + 1} large={first} />
            <Avatar name={player.pseudo} src={player.avatar} size={first ? 'lg' : 'xl'} />
            <PlayerLink pseudo={player.pseudo} className="block max-w-full truncate font-semibold" />
            <Elo value={player.elo} className={`!font-extrabold leading-none tracking-tight ${first ? 'text-xl sm:text-3xl' : 'text-base sm:text-2xl'}`} />
          </li>
        )
      })}
    </ol>
  )
}
