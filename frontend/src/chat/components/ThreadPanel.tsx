import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { usePolled } from '../../api/usePolled'
import { Avatar } from '../../ui/Avatar'
import { PlayerLink } from '../../ui/PlayerLink'
import { PresenceLabel } from '../../ui/Presence'
import { Loading } from '../../ui/Spinner'
import { sendMessage, threadPath, type Thread } from '../services/chatService'
import { MessageForm } from './MessageForm'
import { MessageList } from './MessageList'

// One conversation, refreshed while it is open.
export function ThreadPanel({ pseudo }: { pseudo: string }) {
  const [thread, setThread] = usePolled<Thread>(threadPath(pseudo))

  if (thread === undefined) return <Loading />
  if (thread === null) return <p className="p-4 text-mute">Impossible d’ouvrir cette conversation : ce joueur existe-t-il ?</p>

  const { player, messages } = thread
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line p-3">
        <Link to="/messages" className="text-mute hover:text-paper md:hidden" aria-label="Retour aux conversations">
          <ArrowLeft className="size-5" />
        </Link>
        <Avatar name={player.pseudo} src={player.avatar} size="sm" />
        <div className="min-w-0 leading-tight">
          <PlayerLink pseudo={player.pseudo} className="block truncate font-semibold" />
          <PresenceLabel status={player.status} />
        </div>
      </header>
      <MessageList messages={messages} />
      <MessageForm onSend={(text) => sendMessage(player.pseudo, text).then(setThread)} />
    </div>
  )
}
