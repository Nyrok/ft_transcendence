import { Link } from 'react-router-dom'
import { Crown, Play } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { btn } from '../ui/button'
import type { Detail, Match } from './tournament'

function Player({ name, avatar, winner }: { name: string | null; avatar?: string | null; winner: string | null }) {
  const won = !!winner && winner === name
  const lost = !!winner && !won
  return (
    <div className={`flex h-10 items-center gap-2 px-2.5 ${lost ? 'text-mute' : ''}`}>
      {name ? <Avatar name={name} src={avatar} size="sm" /> : <span className="size-7 shrink-0 rounded-full bg-raised" />}
      <span className={`min-w-0 flex-1 truncate ${won ? 'font-semibold' : name ? 'font-medium' : 'text-mute'}`}>{name ?? 'À déterminer'}</span>
      {won && <Crown className="size-4 shrink-0 text-accent" aria-label="Vainqueur du match" />}
    </div>
  )
}

export function MatchCard({ match, tournament }: { match: Match; tournament: Detail }) {
  const avatar = (name: string | null) => tournament.players.find((player) => player.pseudo === name)?.avatar
  return (
    <li className={`divide-y divide-line rounded-md bg-panel ${match.mine ? 'ring-1 ring-accent' : ''}`}>
      <Player name={match.a} avatar={avatar(match.a)} winner={match.winner} />
      <Player name={match.b} avatar={avatar(match.b)} winner={match.winner} />
      {match.mine && (
        <Link to={`/partie?mode=online&cadence=${tournament.cadence}&match=${match.id}&tournoi=${tournament.id}`} className={`${btn('primary')} w-full rounded-t-none`}>
          <Play />
          Jouer mon match
        </Link>
      )}
    </li>
  )
}
