import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Field, btn, card, eyebrow } from '../components/ui'
import { rules, useAuth } from '../lib/auth'

export default function Auth({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup'
  const { user, login, signup: register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ pseudo: '', email: '', password: '' })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [serverError, setServerError] = useState('')
  const [pending, setPending] = useState(false)

  const errors = {
    pseudo: rules.pseudo(values.pseudo),
    email: signup ? rules.email(values.email) : '',
    // Login only checks presence: rules apply at signup, the server decides.
    password: signup ? rules.password(values.password) : values.password ? '' : 'Mot de passe requis',
  }
  const show = (k: keyof typeof values) => (touched[k] ? errors[k] : '')

  if (user) return <Navigate to="/lobby" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTouched({ pseudo: true, email: true, password: true })
    if (Object.values(errors).some(Boolean)) return
    setPending(true)
    setServerError('')
    try {
      if (signup) await register(values.pseudo, values.email, values.password)
      else await login(values.pseudo, values.password)
      navigate('/lobby')
    } catch (err) {
      setServerError((err as Error).message)
      setPending(false)
    }
  }

  const bind = (k: keyof typeof values) => ({
    name: k,
    value: values[k],
    onChange: (e: { target: { value: string } }) => setValues({ ...values, [k]: e.target.value }),
    onBlur: () => setTouched({ ...touched, [k]: true }),
    error: show(k),
  })

  return (
    <div className="relative min-h-dvh">
      <Link
        to="/"
        aria-label="Retour à l’accueil"
        className="absolute right-4 top-4 grid size-14 place-items-center rounded-full bg-plum-raised text-xl hover:bg-[#5e4b77]"
      >
        ✕
      </Link>

      <main className="mx-auto grid min-h-dvh max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_minmax(0,34rem)] lg:gap-20">
        <section className="max-lg:hidden">
          <p className={eyebrow}>64 cases. Votre histoire.</p>
          <h1 className="mt-8 text-6xl font-bold leading-[1.1] tracking-tight">
            Les belles parties commencent par une rencontre.
          </h1>
          <p className="mt-8 max-w-xl text-xl leading-relaxed text-lilac-muted">
            Un club ouvert à tous les niveaux. Un espace pour apprendre, se défier et revenir.
          </p>
          <blockquote className={`${card} mt-10 p-8`}>
            <p className="text-2xl leading-snug">« Une petite partie après les cours, et parfois une grande victoire. »</p>
            <footer className="mt-5 text-sm text-lilac-muted">Léa · étudiante, membre depuis 2025</footer>
          </blockquote>
        </section>

        <form onSubmit={submit} noValidate className={`${card} p-7 sm:p-12`}>
          <h2 className="text-4xl font-bold tracking-tight">{signup ? 'Bienvenue au club.' : 'Heureux de vous revoir.'}</h2>
          <p className="mt-4 text-lg text-lilac-muted">
            {signup ? 'Votre prochaine partie commence ici.' : 'Le plateau n’attend plus que vous.'}
          </p>

          <div className="mt-8 grid gap-4">
            <Field label="Pseudo" placeholder="Votre pseudo" autoComplete="username" autoFocus {...bind('pseudo')} />
            {signup && (
              <Field label="Adresse email" type="email" placeholder="vous@universite.fr" autoComplete="email" {...bind('email')} />
            )}
            <Field
              label="Mot de passe"
              type="password"
              placeholder="••••••••"
              autoComplete={signup ? 'new-password' : 'current-password'}
              hint={signup ? '8 caractères minimum, dont 1 chiffre' : 'Connexion sécurisée et chiffrée'}
              {...bind('password')}
            />
          </div>

          {serverError && (
            <p role="alert" className="mt-4 rounded-xl bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
              {serverError}
            </p>
          )}
          <button type="submit" disabled={pending} className={`${btn('primary', 'lg')} mt-4 w-full`}>
            {signup ? 'Créer mon compte →' : 'Se connecter →'}
          </button>
          {/* TODO: OAuth is a substitute module; wire to /api/auth/github if it gets picked. */}
          <button type="button" disabled className={`${btn('outline', 'lg')} mt-7 w-full`} title="Bientôt disponible">
            Continuer avec GitHub
          </button>

          <p className="mt-10 text-lilac-muted">{signup ? 'Déjà membre du club ?' : 'Pas encore de compte ?'}</p>
          <Link to={signup ? '/connexion' : '/inscription'} className={`${btn('secondary', 'lg')} mt-4 w-full`}>
            {signup ? 'Se connecter' : 'Créer un compte'}
          </Link>

          <p className="mt-10 text-sm leading-relaxed text-lilac-muted">
            En continuant, vous acceptez nos{' '}
            <Link to="/terms" className="underline hover:text-lilac">
              conditions d’utilisation
            </Link>{' '}
            et notre{' '}
            <Link to="/privacy" className="underline hover:text-lilac">
              politique de confidentialité
            </Link>
            . Vos données restent privées.
          </p>
        </form>
      </main>
    </div>
  )
}
