import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Field, PublicHeader, Status, btn } from '../components/ui'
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
    // At login the first field takes a pseudo or an email: the server decides.
    pseudo: signup ? rules.pseudo(values.pseudo) : values.pseudo.trim() ? '' : 'Pseudo ou email requis',
    email: signup ? rules.email(values.email) : '',
    // Login only checks presence: rules apply at signup, the server decides.
    password: signup ? rules.password(values.password) : values.password ? '' : 'Mot de passe requis',
  }
  const show = (k: keyof typeof values) => (touched[k] ? errors[k] : '')

  if (user) return <Navigate to="/jouer" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTouched({ pseudo: true, email: true, password: true })
    if (Object.values(errors).some(Boolean)) return
    setPending(true)
    setServerError('')
    try {
      if (signup) await register(values.pseudo, values.email, values.password)
      else await login(values.pseudo.trim(), values.password)
      navigate('/jouer')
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
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-sm flex-1 px-5 py-12">
        <form onSubmit={submit} noValidate>
          <h1 className="text-3xl font-extrabold leading-none tracking-tight">{signup ? 'Créer un compte' : 'Connexion'}</h1>
          <p className="mt-2 text-mute">{signup ? 'Il suffit d’un pseudo, d’un email et d’un mot de passe.' : 'Entrez votre pseudo ou votre email, puis votre mot de passe.'}</p>

          <div className="mt-7 grid gap-2">
            <Field label={signup ? 'Pseudo' : 'Pseudo ou email'} autoComplete="username" autoFocus {...bind('pseudo')} />
            {signup && <Field label="Adresse email" type="email" placeholder="vous@exemple.fr" autoComplete="email" {...bind('email')} />}
            <Field
              label="Mot de passe"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              hint={signup ? '8 caractères minimum, dont 1 chiffre' : undefined}
              {...bind('password')}
            />
          </div>

          <Status error={serverError} />
          <button type="submit" disabled={pending} className={`${btn('primary', 'lg')} mt-3 w-full`}>
            {signup ? 'Créer mon compte' : 'Se connecter'}
            <ArrowRight />
          </button>

          <p className="mt-7 text-mute">
            {signup ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
            <Link to={signup ? '/connexion' : '/inscription'} className="font-medium text-paper underline underline-offset-4 hover:text-accent">
              {signup ? 'Se connecter' : 'Créer un compte'}
            </Link>
          </p>

        </form>
      </main>
    </div>
  )
}
