import { Link } from 'react-router-dom'
import { ArrowLeft, Ban } from 'lucide-react'
import { usePolled } from '../../api/usePolled'
import { Avatar } from '../../ui/Avatar'
import { btn } from '../../ui/button'
import { PlayerLink } from '../../ui/PlayerLink'
import { PresenceLabel } from '../../ui/Presence'
import { Loading } from '../../ui/Spinner'
import { useChatEvents } from '../hooks/useChatEvents'
import { useTyping } from '../hooks/useTyping'
import { block, sendMessage, threadPath, unblock, type Thread } from '../services/chatService'
import { ChallengeButton } from './ChallengeButton'
import { MessageForm } from './MessageForm'
import { MessageList } from './MessageList'

export function ThreadPanel({ pseudo }: { pseudo: string }) {
  const [thread, setThread, reload] = usePolled<Thread>(threadPath(pseudo))
  const typing = useTyping(pseudo)

  // Pushed by the server: no waiting for the next poll to see a message, a receipt or "typing".
  useChatEvents((event) => {
    if (event.from.toLowerCase() !== pseudo.toLowerCase()) return
    if (event.kind === 'typing') return typing.heard()
    typing.stopped()
    reload()
  })

  if (thread === undefined) return <Loading />
  if (thread === null) return <p className="p-4 text-mute">Impossible d’ouvrir cette conversation : ce joueur existe-t-il ?</p>

  const { player, messages, blocked, muted } = thread
  const closed = blocked ? `Vous avez bloqué ${player.pseudo} : vous ne recevez plus ses messages.` : muted ? `${player.pseudo} ne reçoit pas vos messages.` : null
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line p-3">
        <Link to="/messages" className="text-mute hover:text-paper md:hidden" aria-label="Retour aux conversations">
          <ArrowLeft className="size-5" />
        </Link>
        <Avatar name={player.pseudo} src={player.avatar} size="sm" />
        <div className="min-w-0 flex-1 leading-tight">
          <PlayerLink pseudo={player.pseudo} className="block truncate font-semibold" />
          <PresenceLabel status={player.status} />
        </div>
        {!closed && <ChallengeButton pseudo={player.pseudo} variant="ghost" onSent={reload} />}
        <button className={btn('ghost')} onClick={() => (blocked ? unblock : block)(player.pseudo).then(setThread)} aria-pressed={blocked} title={blocked ? 'Débloquer' : 'Bloquer'}>
          <Ban className={blocked ? 'text-danger' : ''} />
          <span className="sr-only">{blocked ? `Débloquer ${player.pseudo}` : `Bloquer ${player.pseudo}`}</span>
        </button>
      </header>
      <MessageList messages={messages} pseudo={player.pseudo} typing={typing.theirs} />
      {closed ? (
        <p className="border-t border-line p-3 text-mute">{closed}</p>
      ) : (
        <MessageForm onSend={(text) => sendMessage(player.pseudo, text).then(setThread)} onTyping={typing.mine} />
      )}
    </div>
  )
}
