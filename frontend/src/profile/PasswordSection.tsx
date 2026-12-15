import type { FormEvent } from 'react'
import { KeyRound } from 'lucide-react'
import { rules } from '../auth/rules'
import type { User } from '../auth/user'
import { btn } from '../ui/button'
import { Field } from '../ui/Field'
import { Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { useForm } from '../ui/useForm'
import { changePassword } from './profileApi'
import { Section } from './Section'
import { useProfileAction } from './useProfileAction'

export function PasswordSection({ user }: { user: User }) {
  const form = useForm({ current: '', password: '', confirm: '' }, (v) => ({
    current: v.current ? '' : 'Mot de passe actuel requis',
    password: rules.password(v.password),
    confirm: v.confirm === v.password ? '' : 'Les deux mots de passe ne correspondent pas',
  }))
  const { pending, error, done, run } = useProfileAction()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!form.isValid()) return
    const changed = await run(() => changePassword(form.values.current, form.values.password), 'Mot de passe modifié. Vos autres sessions ont été fermées.')
    if (changed) form.reset()
  }

  return (
    <Section title="Mot de passe">
      <form onSubmit={submit} noValidate className="grid gap-2">
        {/* Lets password managers tie the new password to the account. */}
        <input type="text" name="username" autoComplete="username" value={user.pseudo} readOnly hidden />
        <Field label="Mot de passe actuel" type="password" autoComplete="current-password" {...form.bind('current')} />
        <Field label="Nouveau mot de passe" type="password" autoComplete="new-password" hint="8 caractères minimum, dont 1 chiffre" {...form.bind('password')} />
        <Field label="Confirmer le nouveau mot de passe" type="password" autoComplete="new-password" {...form.bind('confirm')} />
        <Status error={error} done={done} />
        <button type="submit" className={`${btn('primary')} justify-self-start`} disabled={pending}>
          {pending ? <Spinner /> : <KeyRound />}
          Changer le mot de passe
        </button>
      </form>
    </Section>
  )
}
