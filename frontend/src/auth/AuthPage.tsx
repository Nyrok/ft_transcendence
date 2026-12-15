import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { LegalLinks } from '../layout/LegalLinks'
import { PublicHeader } from '../layout/PublicHeader'
import { btn } from '../ui/button'
import { Field } from '../ui/Field'
import { Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { useAction } from '../ui/useAction'
import { useForm } from '../ui/useForm'
import { useAuth } from './AuthProvider'
import { rules } from './rules'

const HOME = '/jouer'

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const isSignup = mode === 'signup'
  const { user, login, signup } = useAuth()
  const navigate = useNavigate()
  const { pending, error, run } = useAction()
  // Logging in takes a pseudo or an email: the server decides.
  const form = useForm({ pseudo: '', email: '', password: '' }, (v) =>
    isSignup
      ? { pseudo: rules.pseudo(v.pseudo), email: rules.email(v.email), password: rules.password(v.password) }
      : { pseudo: v.pseudo.trim() ? '' : 'Pseudo ou email requis', password: v.password ? '' : 'Mot de passe requis' },
  )

  if (user) return <Navigate to={HOME} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!form.isValid()) return
    const { pseudo, email, password } = form.values
    if (await run(() => (isSignup ? signup(pseudo, email, password) : login(pseudo.trim(), password)))) navigate(HOME)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-sm flex-1 px-5 py-12">
        <form onSubmit={submit} noValidate>
          <h1 className="text-3xl font-extrabold leading-none tracking-tight">{isSignup ? 'Créer un compte' : 'Connexion'}</h1>
          <div className="mt-7 grid gap-2">
            <Field label={isSignup ? 'Pseudo' : 'Pseudo ou email'} autoComplete="username" autoFocus {...form.bind('pseudo')} />
            {isSignup && <Field label="Adresse email" type="email" placeholder="vous@exemple.fr" autoComplete="email" {...form.bind('email')} />}
            <Field
              label="Mot de passe"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              hint={isSignup ? '8 caractères minimum, dont 1 chiffre' : undefined}
              {...form.bind('password')}
            />
          </div>
          <Status error={error} />
          <button type="submit" disabled={pending} className={`${btn('primary', 'lg')} mt-3 w-full`}>
            {isSignup ? 'Créer mon compte' : 'Se connecter'}
            {pending ? <Spinner /> : <ArrowRight />}
          </button>
          <p className="mt-7 text-mute">
            {isSignup ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
            <Link to={isSignup ? '/connexion' : '/inscription'} className="font-medium text-paper underline underline-offset-4 hover:text-accent">
              {isSignup ? 'Se connecter' : 'Créer un compte'}
            </Link>
          </p>
        </form>
        <LegalLinks className="mt-10" />
      </main>
    </div>
  )
}
