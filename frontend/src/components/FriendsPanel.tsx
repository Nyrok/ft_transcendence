import { useState, type FormEvent } from 'react'
import { Check, Clock, Inbox, UserPlus, Users, X } from 'lucide-react'
import { Avatar, Field, btn } from './ui'
import { rules, useAuth } from '../lib/auth'
import { statusLabel, useFriends, type FriendStatus } from '../services/friends'

const dot: Record<FriendStatus, string> = { online: 'bg-ok', playing: 'bg-accent', offline: 'bg-mute/50' }

export function StatusDot({ status }: { status: FriendStatus }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${dot[status]}`} />
}

const row = 'flex items-center gap-3 border-b border-line py-2.5'
const heading = 'mt-7 flex items-center gap-1.5 border-b border-line pb-2 text-xs font-medium text-mute [&_svg]:size-3.5'

/** Content of the friends page: add a friend, answer requests, see who is online. */
export default function FriendsPanel() {
  const { user } = useAuth()
  const { friends, incoming, outgoing, request, accept, remove } = useFriends()
  const [pseudo, setPseudo] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>, done = '') {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(done)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function add(e: FormEvent) {
    e.preventDefault()
    const name = pseudo.trim()
    const invalid = rules.pseudo(name) || (name.toLowerCase() === user?.pseudo.toLowerCase() ? 'C’est votre propre pseudo' : '')
    if (invalid) return setError(invalid)
    run(async () => {
      await request(name)
      setPseudo('')
    }, `Demande envoyée à ${name}.`)
  }

  return (
    <>
      <form onSubmit={add} noValidate className="mt-5 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Field label="Ajouter un ami" name="friend" placeholder="Son pseudo" autoComplete="off" value={pseudo} onChange={(e) => setPseudo(e.target.value)} error={error} hint={notice} />
        </div>
        <button className={`${btn('primary')} mt-[1.6rem] h-10`} disabled={busy || !pseudo.trim()}>
          <UserPlus />
          Envoyer
        </button>
      </form>

      {incoming.length > 0 && (
        <section aria-labelledby="friends-incoming">
          <h2 id="friends-incoming" className={heading}>
            <Inbox />
            Demandes reçues
          </h2>
          <ul>
            {incoming.map((r) => (
              <li key={r.pseudo} className={row}>
                <Avatar name={r.pseudo} src={r.avatar} size="sm" />
                <span className="flex-1 truncate font-medium">
                  {r.pseudo} <span className="ml-1 text-xs font-normal text-mute">{r.elo.toLocaleString('fr-FR')}</span>
                </span>
                <button className={btn('primary')} disabled={busy} onClick={() => run(() => accept(r.pseudo))}>
                  <Check />
                  Accepter
                </button>
                <button className={btn('ghost')} disabled={busy} onClick={() => run(() => remove(r.pseudo))} aria-label={`Refuser la demande de ${r.pseudo}`} title="Refuser">
                  <X />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="friends-list">
        <h2 id="friends-list" className={heading}>
          <Users />
          Vos amis · {friends.length}
        </h2>
        <ul>
          {friends.map((f) => (
            <li key={f.pseudo} className={row}>
              <Avatar name={f.pseudo} src={f.avatar} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">
                  {f.pseudo} <span className="ml-1 text-xs font-normal text-mute">{f.elo.toLocaleString('fr-FR')}</span>
                </span>
              </span>
              <span className="flex items-center gap-1.5 text-xs text-mute">
                <StatusDot status={f.status} />
                {statusLabel[f.status]}
              </span>
              <button className={btn('ghost')} disabled={busy} onClick={() => run(() => remove(f.pseudo), `${f.pseudo} a été retiré de vos amis.`)} aria-label={`Retirer ${f.pseudo} de vos amis`} title="Retirer">
                <X />
              </button>
            </li>
          ))}
          {friends.length === 0 && <li className="py-3 text-mute">Vous n’avez pas encore d’ami.</li>}
        </ul>
      </section>

      {outgoing.length > 0 && (
        <section aria-labelledby="friends-outgoing">
          <h2 id="friends-outgoing" className={heading}>
            <Clock />
            En attente de réponse
          </h2>
          <ul>
            {outgoing.map((r) => (
              <li key={r.pseudo} className={row}>
                <Avatar name={r.pseudo} src={r.avatar} size="sm" />
                <span className="flex-1 truncate font-medium">{r.pseudo}</span>
                <button className={btn('ghost')} disabled={busy} onClick={() => run(() => remove(r.pseudo))} aria-label={`Annuler la demande envoyée à ${r.pseudo}`}>
                  Annuler
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
