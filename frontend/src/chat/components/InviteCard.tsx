import { Link } from 'react-router-dom'
import { Swords } from 'lucide-react'
import { cadenceLabel } from '../../game/cadences'
import { btn } from '../../ui/button'
import { INVITE_PLAYED, type Message } from '../services/chatService'

export function InviteCard({ message, pseudo }: { message: Message; pseudo: string }) {
  const played = message.data === INVITE_PLAYED
  return (
    <div className="grid gap-2 rounded-lg border border-line bg-ink px-3 py-2.5">
      <p className="flex items-center gap-2 font-semibold">
        <Swords className="size-4 text-accent" />
        {message.mine ? `Vous défiez ${pseudo}` : `${pseudo} vous défie`}
      </p>
      {played ? (
        <p className="text-xs text-mute">Partie jouée</p>
      ) : (
        <>
          <p className="text-xs text-mute">{cadenceLabel(message.data ?? '')} · classée</p>
          <Link to={`/partie?mode=online&cadence=${message.data}&challenge=${message.id}&avec=${encodeURIComponent(pseudo)}`} className={btn('primary')}>
            {message.mine ? 'Rejoindre la partie' : 'Accepter et jouer'}
          </Link>
        </>
      )}
    </div>
  )
}
