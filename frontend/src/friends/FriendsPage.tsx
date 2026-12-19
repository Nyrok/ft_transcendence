import { Check, Clock, Inbox, MessageCircle, Users, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ChallengeButton } from '../chat/components/ChallengeButton'
import { AppShell } from '../layout/AppShell'
import { PageTitle } from '../layout/PageTitle'
import { btn } from '../ui/button'
import { PresenceLabel } from '../ui/Presence'
import { useAction } from '../ui/useAction'
import { AddFriendForm } from './AddFriendForm'
import { FriendSection } from './FriendSection'
import { useFriends } from './FriendsProvider'
import { PersonRow } from './PersonRow'

function Friends() {
  const { friends, incoming, outgoing, accept, remove } = useFriends()
  const action = useAction()
  const busy = action.pending

  return (
    <>
      <AddFriendForm action={action} />

      {incoming.length > 0 && (
        <FriendSection icon={Inbox} title="Demandes reçues">
          {incoming.map((person) => (
            <PersonRow key={person.pseudo} person={person}>
              <button className={btn('primary')} disabled={busy} onClick={() => action.run(() => accept(person.pseudo))}>
                <Check />
                Accepter
              </button>
              <button className={btn('ghost')} disabled={busy} onClick={() => action.run(() => remove(person.pseudo))} aria-label={`Refuser la demande de ${person.pseudo}`} title="Refuser">
                <X />
              </button>
            </PersonRow>
          ))}
        </FriendSection>
      )}

      <FriendSection icon={Users} title={`Vos amis · ${friends.length}`}>
        {friends.map((friend) => (
          <PersonRow key={friend.pseudo} person={friend}>
            <PresenceLabel status={friend.status} />
            <Link to={`/messages/${encodeURIComponent(friend.pseudo)}`} className={btn('ghost')} aria-label={`Écrire à ${friend.pseudo}`} title="Message">
              <MessageCircle />
            </Link>
            <ChallengeButton pseudo={friend.pseudo} variant="ghost" />
            <button className={btn('ghost')} disabled={busy} onClick={() => action.run(() => remove(friend.pseudo), `${friend.pseudo} a été retiré de vos amis.`)} aria-label={`Retirer ${friend.pseudo} de vos amis`} title="Retirer">
              <X />
            </button>
          </PersonRow>
        ))}
        {friends.length === 0 && <li className="py-3 text-mute">Vous n’avez pas encore d’ami.</li>}
      </FriendSection>

      {outgoing.length > 0 && (
        <FriendSection icon={Clock} title="En attente de réponse">
          {outgoing.map((person) => (
            <PersonRow key={person.pseudo} person={person} showElo={false}>
              <button className={btn('ghost')} disabled={busy} onClick={() => action.run(() => remove(person.pseudo))} aria-label={`Annuler la demande envoyée à ${person.pseudo}`}>
                Annuler
              </button>
            </PersonRow>
          ))}
        </FriendSection>
      )}
    </>
  )
}

// useFriends needs the provider that AppShell sets up, hence the inner component.
export function FriendsPage() {
  return (
    <AppShell>
      <PageTitle title="Amis" />
      <Friends />
    </AppShell>
  )
}
