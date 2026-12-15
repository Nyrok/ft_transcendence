import type { FormEvent } from 'react'
import { Save } from 'lucide-react'
import { rules } from '../auth/rules'
import type { User } from '../auth/user'
import { btn } from '../ui/button'
import { Field } from '../ui/Field'
import { Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { useForm } from '../ui/useForm'
import { updateProfile } from './profileApi'
import { Section } from './Section'
import { useProfileAction } from './useProfileAction'

export function InfoSection({ user }: { user: User }) {
  const form = useForm({ pseudo: user.pseudo, email: user.email }, (v) => ({ pseudo: rules.pseudo(v.pseudo), email: rules.email(v.email) }))
  const { pending, error, done, run } = useProfileAction()
  const { pseudo, email } = form.values
  const unchanged = pseudo === user.pseudo && email === user.email

  function submit(e: FormEvent) {
    e.preventDefault()
    if (form.isValid()) run(() => updateProfile(pseudo, email), 'Profil mis à jour.')
  }

  return (
    <Section title="Informations">
      <form onSubmit={submit} noValidate className="grid gap-2">
        <Field label="Pseudo" autoComplete="username" hint="3 à 20 caractères : lettres, chiffres ou _" {...form.bind('pseudo')} />
        <Field label="Adresse email" type="email" autoComplete="email" {...form.bind('email')} />
        <Status error={error} done={done} />
        <button type="submit" className={`${btn('primary')} justify-self-start`} disabled={pending || unchanged}>
          {pending ? <Spinner /> : <Save />}
          Enregistrer
        </button>
      </form>
    </Section>
  )
}
