import { useEffect, useState } from 'react'
import { request } from '../api/request'
import { useAuth } from '../auth/AuthProvider'
import { AppShell } from '../layout/AppShell'
import { PageTitle } from '../layout/PageTitle'
import { Avatar } from '../ui/Avatar'
import { Elo } from '../ui/Elo'
import { PlayerLink } from '../ui/PlayerLink'
import { Loading } from '../ui/Spinner'
import { Podium } from './Podium'
import { Rank } from './Rank'

export type Ranked = { pseudo: string; elo: number; avatar: string | null }

const PODIUM = 3

export function LeaderboardPage() {
  const { user } = useAuth()
  const [players, setPlayers] = useState<Ranked[] | null>(null)
  useEffect(() => void request<Ranked[]>('/api/leaderboard').then(setPlayers, () => setPlayers([])), [])
  const isMe = (player: Ranked) => player.pseudo === user?.pseudo

  return (
    <AppShell>
      <PageTitle title="Classement" />
      {!players && <Loading />}
      {players?.length === 0 && <p className="py-5 text-mute">Le classement est indisponible pour l’instant.</p>}
      {players && <Podium players={players} isMe={isMe} />}
      <ol start={PODIUM + 1} className="mt-2 grid gap-2">
        {players?.slice(PODIUM).map((player, i) => (
          <li key={player.pseudo} className={`flex items-center gap-3 rounded-md bg-panel px-3 py-2.5 ${isMe(player) ? 'ring-1 ring-accent' : ''}`}>
            <Rank rank={i + PODIUM + 1} />
            <Avatar name={player.pseudo} src={player.avatar} />
            <PlayerLink pseudo={player.pseudo} className="block min-w-0 flex-1 truncate font-semibold" />
            <Elo value={player.elo} className="text-xl !font-extrabold tracking-tight" />
          </li>
        ))}
      </ol>
    </AppShell>
  )
}
