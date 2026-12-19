import { Link } from 'react-router-dom'
import { Check, Clock, MessageCircle, UserMinus, UserPlus } from 'lucide-react'
import { ChallengeButton } from '../../chat/components/ChallengeButton'
import { useFriends } from '../../friends/FriendsProvider'
import { btn } from '../../ui/button'
import { Spinner } from '../../ui/Spinner'
import { Status } from '../../ui/Status'
import { useAction } from '../../ui/useAction'
import type { Friendship } from '../services/playerService'

// Write to the player and change the friendship, whatever it is now.
export function PlayerActions({ pseudo, friendship, onChange }: { pseudo: string; friendship: Friendship; onChange: () => Promise<unknown> }) {
  const friends = useFriends()
  const action = useAction()
  const run = (call: (pseudo: string) => Promise<void>, done: string) => action.run(() => call(pseudo).then(onChange), done)

  const friendButton = {
    none: { label: 'Ajouter en ami', icon: UserPlus, variant: 'secondary', onClick: () => run(friends.request, `Demande envoyée à ${pseudo}.`) },
    incoming: { label: 'Accepter sa demande', icon: Check, variant: 'secondary', onClick: () => run(friends.accept, `${pseudo} est maintenant votre ami.`) },
    outgoing: { label: 'Annuler la demande', icon: Clock, variant: 'ghost', onClick: () => run(friends.remove, 'Demande annulée.') },
    friends: { label: 'Retirer des amis', icon: UserMinus, variant: 'ghost', onClick: () => run(friends.remove, `${pseudo} a été retiré de vos amis.`) },
  } as const
  const { label, icon: Icon, variant, onClick } = friendButton[friendship]

  return (
    <div className="border-b border-line py-5">
      <div className="flex flex-wrap gap-2">
        <Link to={`/messages/${encodeURIComponent(pseudo)}`} className={btn('primary')}>
          <MessageCircle />
          Envoyer un message
        </Link>
        <ChallengeButton pseudo={pseudo} label="Défier" />
        <button className={btn(variant)} disabled={action.pending} onClick={onClick}>
          {action.pending ? <Spinner /> : <Icon />}
          {label}
        </button>
      </div>
      <div className="mt-2 min-h-5 text-xs">
        <Status error={action.error} done={action.done} />
      </div>
    </div>
  )
}
