import { useState, type FormEvent } from 'react'
import { Avatar, Field, btn } from './ui'
import { rules, useAuth } from '../lib/auth'
import { statusLabel, useFriends, type FriendStatus } from '../services/friends'

const dot: Record<FriendStatus, string> = { online: 'bg-emerald-400', playing: 'bg-gold', offline: 'bg-lilac-dim' }

export function StatusDot({ status }: { status: FriendStatus }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${dot[status]}`} />
}

const row = 'flex items-center gap-3 rounded-xl bg-plum-deep/60 p-3'
const small = 'h-9 rounded-lg px-3 text-xs font-semibold transition disabled:opacity-50'

/** Content of the Amis dialog: add a friend, answer requests, see who is online. */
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
      <form onSubmit={add} noValidate className="grid gap-2">
        <Field
          label="Ajouter un ami"
          name="friend"
          placeholder="Son pseudo"
          autoComplete="off"
          value={pseudo}
          onChange={(e) => setPseudo(e.target.value)}
          error={error}
          hint={notice}
        />
        <button className={btn('secondary')} disabled={busy || !pseudo.trim()}>
          Envoyer la demande
        </button>
      </form>

      {incoming.length > 0 && (
        <section aria-labelledby="friends-incoming">
          <h3 id="friends-incoming" className="mb-2 text-sm font-semibold text-lilac">
            Demandes reçues
          </h3>
          <ul className="grid gap-2">
            {incoming.map((r) => (
              <li key={r.pseudo} className={row}>
                <Avatar name={r.pseudo} src={r.avatar} size="sm" />
                <span className="flex-1">
                  <span className="block font-semibold text-lilac">{r.pseudo}</span>
                  <span className="text-xs">{r.elo.toLocaleString('fr-FR')}</span>
                </span>
                <button className={`${small} bg-gold text-plum`} disabled={busy} onClick={() => run(() => accept(r.pseudo))}>
                  Accepter
                </button>
                <button
                  className={`${small} bg-plum-raised text-lilac`}
                  disabled={busy}
                  onClick={() => run(() => remove(r.pseudo))}
                  aria-label={`Refuser la demande de ${r.pseudo}`}
                >
                  Refuser
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="friends-list">
        <h3 id="friends-list" className="mb-2 text-sm font-semibold text-lilac">
          Vos amis ({friends.length})
        </h3>
        <ul className="grid max-h-72 gap-2 overflow-y-auto">
          {friends.map((f) => (
            <li key={f.pseudo} className={row}>
              <Avatar name={f.pseudo} src={f.avatar} size="sm" />
              <span className="flex-1">
                <span className="block font-semibold text-lilac">{f.pseudo}</span>
                <span className="flex items-center gap-1.5 text-xs">
                  <StatusDot status={f.status} />
                  {f.elo.toLocaleString('fr-FR')} · {statusLabel[f.status]}
                </span>
              </span>
              <button
                className={`${small} text-lilac-muted hover:bg-plum-raised hover:text-lilac`}
                disabled={busy}
                onClick={() => run(() => remove(f.pseudo), `${f.pseudo} a été retiré de vos amis.`)}
                aria-label={`Retirer ${f.pseudo} de vos amis`}
              >
                Retirer
              </button>
            </li>
          ))}
          {friends.length === 0 && <li className="text-sm">Pas encore d’amis. Ajoutez un joueur avec son pseudo.</li>}
        </ul>
      </section>

      {outgoing.length > 0 && (
        <section aria-labelledby="friends-outgoing">
          <h3 id="friends-outgoing" className="mb-2 text-sm font-semibold text-lilac">
            En attente de réponse
          </h3>
          <ul className="grid gap-2">
            {outgoing.map((r) => (
              <li key={r.pseudo} className={row}>
                <Avatar name={r.pseudo} src={r.avatar} size="sm" />
                <span className="flex-1 font-semibold text-lilac">{r.pseudo}</span>
                <button
                  className={`${small} text-lilac-muted hover:bg-plum-raised hover:text-lilac`}
                  disabled={busy}
                  onClick={() => run(() => remove(r.pseudo))}
                  aria-label={`Annuler la demande envoyée à ${r.pseudo}`}
                >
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
