import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import AppShell from '../components/AppShell'
import { Award, CircleX, Handshake, History, ImageUp, KeyRound, LogOut, Save, Trash2, Trophy } from 'lucide-react'
import { Avatar, Field, PageTitle, Status, btn, gold } from '../components/ui'
import { rules, useAuth, type User } from '../lib/auth'
import { cadenceLabel, resultLabel } from '../lib/data'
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

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-6 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {text && <p className="mt-1 text-xs text-mute">{text}</p>}
      </div>
      <div className="grid content-start gap-3">{children}</div>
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
    <Section title="Avatar" text="PNG, JPEG ou WebP, 2 Mo max.">
      <div className="flex items-center gap-4">
        <Avatar name={user.pseudo} src={user.avatar} size="lg" />
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept={AVATAR_TYPES.join(',')} onChange={pick} className="sr-only" id="avatar-file" />
          <button className={btn('secondary')} disabled={pending} onClick={() => input.current?.click()}>
            <ImageUp />
            {user.avatar ? 'Changer d’image' : 'Choisir une image'}
          </button>
          {user.avatar && (
            <button className={btn('ghost')} disabled={pending} onClick={() => run(removeAvatar, 'Avatar par défaut rétabli.')}>
              <Trash2 />
              Retirer l’image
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
    <Section title="Informations">
      <form onSubmit={submit} noValidate className="grid gap-2">
        <Field label="Pseudo" autoComplete="username" hint="3 à 20 caractères : lettres, chiffres ou _" {...bind('pseudo')} />
        <Field label="Adresse email" type="email" autoComplete="email" {...bind('email')} />
        <Status error={error} done={done} />
        <button type="submit" className={`${btn('primary')} justify-self-start`} disabled={pending || unchanged}>
          <Save />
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
    <Section title="Mot de passe">
      <form onSubmit={submit} noValidate className="grid gap-2">
        {/* Lets password managers tie the new password to the account. */}
        <input type="text" name="username" autoComplete="username" value={user.pseudo} readOnly hidden />
        <Field label="Mot de passe actuel" autoComplete="current-password" {...bind('current')} />
        <Field label="Nouveau mot de passe" autoComplete="new-password" hint="8 caractères minimum, dont 1 chiffre" {...bind('password')} />
        <Field label="Confirmer le nouveau mot de passe" autoComplete="new-password" {...bind('confirm')} />
        <Status error={error} done={done} />
        <button type="submit" className={`${btn('primary')} justify-self-start`} disabled={pending}>
          <KeyRound />
          Changer le mot de passe
        </button>
      </form>
    </Section>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

export default function Profile() {
  const { user, logout } = useAuth()
  const { stats, history } = user!
  const figures = [
    [user!.elo.toLocaleString('fr-FR'), 'ELO'],
    [stats.best.toLocaleString('fr-FR'), 'Meilleur ELO'],
    [stats.games, 'Parties'],
    [`${stats.games ? Math.round((stats.wins / stats.games) * 100) : 0} %`, 'Victoires'],
  ]
  return (
    <AppShell>
      <PageTitle title={user!.pseudo}>
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {(
            [
              [Trophy, 'text-ok', plural(stats.wins, 'victoire')],
              [Handshake, '', plural(stats.draws, 'nulle')],
              [CircleX, 'text-danger', plural(stats.losses, 'défaite')],
            ] as const
          ).map(([Icon, color, text]) => (
            <span key={text} className="flex items-center gap-1.5">
              <Icon className={`size-4 ${color}`} />
              {text}
            </span>
          ))}
        </span>
      </PageTitle>

      <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
        {figures.map(([value, label], i) => (
          <div key={label} className="py-5">
            {/* The two ratings are gold, like every other ELO on the site. */}
            <dd className={`text-4xl font-extrabold leading-none tracking-tight ${i < 2 ? `inline-block ${gold}` : ''}`}>{value}</dd>
            <dt className="mt-1.5 flex items-center gap-1 text-xs text-mute">
              {i < 2 && <Award className="size-3.5 text-accent" />}
              {label}
            </dt>
          </div>
        ))}
      </dl>

      <section aria-labelledby="history" className="border-b border-line py-6">
        <h2 id="history" className="flex items-center gap-2 font-semibold">
          <History className="size-4 text-mute" />
          Dernières parties
        </h2>
        <ul className="mt-2">
          {history.map((h) => (
            <li key={h.id} className="flex items-center gap-3 border-t border-line py-2 first:border-t-0">
              <span className={`w-16 font-medium ${h.result === 'win' ? 'text-ok' : h.result === 'loss' ? 'text-danger' : 'text-mute'}`}>{resultLabel[h.result]}</span>
              <span className="min-w-0 flex-1 truncate">
                {h.opponent} <span className="text-mute">· {cadenceLabel(h.cadence)}</span>
              </span>
              <span className="text-xs text-mute max-sm:hidden">
                {new Date(h.date.replace(' ', 'T') + 'Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
              </span>
              <span className="w-10 text-right font-semibold">{h.delta > 0 ? `+${h.delta}` : h.delta}</span>
            </li>
          ))}
          {history.length === 0 && <li className="text-mute">Vous n’avez pas encore joué de partie classée.</li>}
        </ul>
      </section>

      <AvatarSection user={user!} />
      <InfoSection user={user!} />
      <PasswordSection user={user!} />

      <button className={`${btn('secondary')} mt-6`} onClick={logout}>
        <LogOut />
        Se déconnecter
      </button>
    </AppShell>
  )
}
