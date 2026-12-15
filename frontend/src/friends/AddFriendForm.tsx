import { useState, type FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { rules } from '../auth/rules'
import { btn } from '../ui/button'
import { Field } from '../ui/Field'
import { Spinner } from '../ui/Spinner'
import type { useAction } from '../ui/useAction'
import { useFriends } from './FriendsProvider'

export function AddFriendForm({ action }: { action: ReturnType<typeof useAction> }) {
  const { user } = useAuth()
  const { request } = useFriends()
  const [pseudo, setPseudo] = useState('')
  const name = pseudo.trim()

  async function submit(e: FormEvent) {
    e.preventDefault()
    const invalid = rules.pseudo(name) || (name.toLowerCase() === user?.pseudo.toLowerCase() ? 'C’est votre propre pseudo' : '')
    if (invalid) return action.setError(invalid)
    if (await action.run(() => request(name), `Demande envoyée à ${name}.`)) setPseudo('')
  }

  return (
    <form onSubmit={submit} noValidate className="mt-5 flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <Field label="Ajouter un ami" name="friend" placeholder="Son pseudo" autoComplete="off" value={pseudo} onChange={(e) => setPseudo(e.target.value)} error={action.error} hint={action.done} />
      </div>
      <button className={`${btn('primary')} mt-[1.6rem] h-10`} disabled={action.pending || !name}>
        {action.pending ? <Spinner /> : <UserPlus />}
        Envoyer
      </button>
    </form>
  )
}
