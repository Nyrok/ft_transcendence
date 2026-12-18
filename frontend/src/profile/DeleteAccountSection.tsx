import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import type { User } from '../auth/user'
import { btn } from '../ui/button'
import { Dialog } from '../ui/Dialog'
import { Field } from '../ui/Field'
import { Spinner } from '../ui/Spinner'
import { useAction } from '../ui/useAction'
import { deleteAccount } from './profileApi'
import { Section } from './Section'

export function DeleteAccountSection({ user }: { user: User }) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const action = useAction()

  function close() {
    setOpen(false)
    setPassword('')
    action.setError('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!password) return action.setError('Mot de passe requis')
    // A full reload drops everything kept in memory about the account.
    if (await action.run(() => deleteAccount(password))) location.replace('/')
  }

  return (
    <Section title="Supprimer le compte" text="Vos données personnelles, messages et amis sont effacés. Vos parties restent chez vos adversaires, sous un nom anonyme.">
      <button className={`${btn('secondary')} justify-self-start text-danger`} onClick={() => setOpen(true)}>
        <Trash2 />
        Supprimer mon compte
      </button>
      <Dialog open={open} onClose={close} title="Supprimer votre compte ?">
        <p>
          Cette action est <b className="text-paper">définitive</b>. Entrez votre mot de passe pour confirmer.
        </p>
        <form onSubmit={submit} noValidate className="grid gap-2">
          <input type="text" name="username" autoComplete="username" value={user.pseudo} readOnly hidden />
          <Field label="Mot de passe" name="delete-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={action.error} />
          <div className="flex gap-2">
            <button type="submit" className={`${btn('danger')} flex-1`} disabled={action.pending || !password}>
              {action.pending ? <Spinner /> : <Trash2 />}
              Supprimer
            </button>
            <button type="button" className={`${btn('secondary')} flex-1`} onClick={close}>
              Annuler
            </button>
          </div>
        </form>
      </Dialog>
    </Section>
  )
}
