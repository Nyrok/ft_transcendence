import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import AppShell from '../components/AppShell'
import { Avatar, Field, btn, card, eyebrow } from '../components/ui'
import { rules, useAuth, type User } from '../lib/auth'
import { AVATAR_TYPES, avatarError, changePassword, removeAvatar, updateProfile, uploadAvatar } from '../services/profile'

/** Runs a profile action: pending flag, server error, success message, and the updated user. */
function useAction() {
  const { setUser } = useAuth()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  async function run(action: () => Promise<User>, success: string) {
    setPending(true)
    setError('')
    setDone('')
    try {
      setUser(await action())
      setDone(success)
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setPending(false)
    }
  }
  return { pending, error, done, setError, run }
}

function Status({ error, done }: { error: string; done: string }) {
  if (error)
    return (
      <p role="alert" className="rounded-xl bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
        {error}
      </p>
    )
  return done ? (
    <p role="status" className="rounded-xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
      {done}
    </p>
  ) : null
}

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className={`${card} grid content-start gap-5 p-6 sm:p-8`}>
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="mt-2 text-sm text-lilac-muted">{text}</p>
      </div>
      {children}
    </section>
  )
}

function AvatarSection({ user }: { user: User }) {
  const input = useRef<HTMLInputElement>(null)
  const { pending, error, done, setError, run } = useAction()

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // the same file can be picked again after an error
    if (!file) return
    const invalid = avatarError(file)
    if (invalid) return setError(invalid)
    run(() => uploadAvatar(file), 'Nouvel avatar enregistré.')
  }

  return (
    <Section title="Avatar" text="PNG, JPEG ou WebP, 2 Mo maximum. Sans image, votre initiale vous représente.">
      <div className="flex items-center gap-5">
        <Avatar name={user.pseudo} src={user.avatar} size="lg" />
        <div className="grid flex-1 gap-2">
          <input ref={input} type="file" accept={AVATAR_TYPES.join(',')} onChange={pick} className="sr-only" id="avatar-file" />
          <button className={btn('secondary')} disabled={pending} onClick={() => input.current?.click()}>
            {user.avatar ? 'Changer d’image' : 'Choisir une image'}
          </button>
          {user.avatar && (
            <button className={btn('ghost')} disabled={pending} onClick={() => run(removeAvatar, 'Avatar par défaut rétabli.')}>
              Revenir à l’avatar par défaut
            </button>
          )}
        </div>
      </div>
      <Status error={error} done={done} />
    </Section>
  )
}

function InfoSection({ user }: { user: User }) {
  const [values, setValues] = useState({ pseudo: user.pseudo, email: user.email })
  const [touched, setTouched] = useState(false)
  const { pending, error, done, run } = useAction()
  const errors = { pseudo: rules.pseudo(values.pseudo), email: rules.email(values.email) }
  const unchanged = values.pseudo === user.pseudo && values.email === user.email

  function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (errors.pseudo || errors.email) return
    run(() => updateProfile(values.pseudo, values.email), 'Profil mis à jour.')
  }

  const bind = (k: keyof typeof values) => ({
    name: k,
    value: values[k],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [k]: e.target.value }),
    error: touched ? errors[k] : '',
  })

  return (
    <Section title="Informations" text="Votre pseudo est visible par les autres joueurs. Votre email reste privé.">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label="Pseudo" autoComplete="username" hint="3 à 20 caractères : lettres, chiffres ou _" {...bind('pseudo')} />
        <Field label="Adresse email" type="email" autoComplete="email" {...bind('email')} />
        <Status error={error} done={done} />
        <button type="submit" className={btn('primary')} disabled={pending || unchanged}>
          Enregistrer
        </button>
      </form>
    </Section>
  )
}

function PasswordSection({ user }: { user: User }) {
  const empty = { current: '', password: '', confirm: '' }
  const [values, setValues] = useState(empty)
  const [touched, setTouched] = useState(false)
  const { pending, error, done, run } = useAction()
  const errors = {
    current: values.current ? '' : 'Mot de passe actuel requis',
    password: rules.password(values.password),
    confirm: values.confirm === values.password ? '' : 'Les deux mots de passe ne correspondent pas',
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (Object.values(errors).some(Boolean)) return
    if (await run(() => changePassword(values.current, values.password), 'Mot de passe modifié. Vos autres sessions ont été fermées.')) {
      setValues(empty)
      setTouched(false)
    }
  }

  const bind = (k: keyof typeof values) => ({
    name: k,
    type: 'password',
    value: values[k],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [k]: e.target.value }),
    error: touched ? errors[k] : '',
  })

  return (
    <Section title="Mot de passe" text="Changer de mot de passe déconnecte vos autres appareils.">
      <form onSubmit={submit} noValidate className="grid gap-4">
        {/* Lets password managers tie the new password to the account. */}
        <input type="text" name="username" autoComplete="username" value={user.pseudo} readOnly hidden />
        <Field label="Mot de passe actuel" autoComplete="current-password" {...bind('current')} />
        <Field label="Nouveau mot de passe" autoComplete="new-password" hint="8 caractères minimum, dont 1 chiffre" {...bind('password')} />
        <Field label="Confirmer le nouveau mot de passe" autoComplete="new-password" {...bind('confirm')} />
        <Status error={error} done={done} />
        <button type="submit" className={btn('primary')} disabled={pending}>
          Changer le mot de passe
        </button>
      </form>
    </Section>
  )
}

export default function Profile() {
  const { user } = useAuth()
  return (
    <AppShell>
      {() => (
        <>
          <p className={eyebrow}>Votre profil</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{user!.pseudo}</h1>
          <p className="mt-3 text-lilac-muted">
            ELO {user!.elo.toLocaleString('fr-FR')} · {user!.stats.games} parties jouées
          </p>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="grid content-start gap-6">
              <AvatarSection user={user!} />
              <InfoSection user={user!} />
            </div>
            <PasswordSection user={user!} />
          </div>
        </>
      )}
    </AppShell>
  )
}
