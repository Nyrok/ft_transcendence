import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { ONLINE } from '../lib/data'

const variants = {
  primary: 'bg-gold text-plum hover:brightness-105',
  secondary: 'bg-plum-raised text-lilac hover:bg-[#5e4b77]',
  outline: 'border border-lilac/20 text-lilac hover:bg-plum-raised/60',
  ghost: 'text-lilac-muted hover:text-lilac hover:bg-plum-raised/50',
}
export type Variant = keyof typeof variants

export const btn = (v: Variant = 'primary', size: 'md' | 'lg' = 'md') =>
  `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:opacity-50 disabled:pointer-events-none ${
    size === 'lg' ? 'h-14 px-6 text-base' : 'h-11 px-5 text-sm'
  } ${variants[v]}`

export const card = 'rounded-2xl bg-plum-card'
export const eyebrow = 'text-xs font-bold uppercase tracking-wider text-gold'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="64, accueil">
      <span className="grid size-11 place-items-center rounded-xl bg-gold text-xl font-extrabold text-plum">64</span>
      {!compact && (
        <span className="text-xs font-semibold uppercase leading-tight tracking-wider text-lilac-muted">
          Le club
          <br />
          d’échecs
        </span>
      )}
    </Link>
  )
}

const avatarSize = { sm: 'size-8 text-sm', md: 'size-10', lg: 'size-24 text-4xl' }

/** Uploaded picture, or the first letter of the pseudo as the default avatar. */
export function Avatar({ name, src, size = 'md' }: { name: string; src?: string | null; size?: keyof typeof avatarSize }) {
  if (src) return <img src={src} alt="" aria-hidden className={`shrink-0 rounded-full object-cover ${avatarSize[size]}`} />
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-lilac-dim font-bold uppercase text-plum ${avatarSize[size]}`}>
      {name[0]}
    </span>
  )
}

export function OnlineDot({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`inline-block size-2 rounded-full bg-emerald-400 ${className}`} />
}

export function PublicHeader() {
  const { user } = useAuth()
  return (
    <header className="border-b border-lilac/10">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-3">
          {user ? (
            <Link to="/lobby" className={btn('primary')}>
              Jouer
            </Link>
          ) : (
            <>
              <Link to="/connexion" className={`${btn('secondary')} max-sm:hidden`}>
                Se connecter
              </Link>
              <Link to="/inscription" className={btn('primary')}>
                Créer un compte
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

export type Panel = 'tournoi' | 'classement' | 'profil' | 'amis'

export function AppHeader({ onOpen }: { onOpen: (p: Panel) => void }) {
  const { user, logout } = useAuth()
  const item = 'shrink-0 rounded-lg px-2.5 py-2 text-sm font-medium text-lilac-muted hover:text-lilac hover:bg-plum-raised/50'
  const panels: [Panel, string][] = [
    ['tournoi', 'Tournois'],
    ['classement', 'Classement'],
    ['profil', 'Profil'],
    ['amis', 'Amis'],
  ]
  return (
    <header className="border-b border-lilac/10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 sm:px-8 md:h-20 md:py-0">
        <Logo compact />
        <nav aria-label="Navigation principale" className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] max-md:order-last max-md:-mx-2.5 max-md:w-[calc(100%+1.25rem)]">
          <NavLink to="/lobby" className={({ isActive }) => `${item} ${isActive ? '!text-gold' : ''}`}>
            Jouer
          </NavLink>
          {panels.map(([p, label]) => (
            <button key={p} className={item} onClick={() => onOpen(p)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 rounded-lg bg-plum-card px-3 py-1.5 text-xs font-semibold text-gold max-lg:hidden">
            <OnlineDot /> {ONLINE.toLocaleString('fr-FR')} en ligne
          </span>
          <Link to="/profil" className="rounded-full focus-visible:outline-2 focus-visible:outline-gold" aria-label="Mon profil">
            <Avatar name={user!.pseudo} src={user!.avatar} />
          </Link>
          <button className={btn('secondary')} onClick={logout} title="Se déconnecter">
            {user?.pseudo} · Quitter
          </button>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-lilac/10">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm text-lilac-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>64 · Le club d’échecs des étudiants. Le plaisir du jeu, la force du collectif.</p>
        <nav className="flex gap-6">
          <Link to="/privacy" className="hover:text-lilac">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-lilac">
            Terms of Service
          </Link>
        </nav>
      </div>
    </footer>
  )
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: ReactNode }

export function Field({ label, error, hint, id, ...input }: FieldProps) {
  const fid = id ?? input.name
  return (
    <div className="grid gap-2">
      <label htmlFor={fid} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={fid}
        aria-invalid={!!error}
        aria-describedby={`${fid}-hint`}
        className={`h-14 rounded-xl border bg-plum-deep px-5 text-base text-lilac placeholder:text-lilac-dim focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold ${
          error ? 'border-rose-300' : 'border-lilac/15'
        }`}
        {...input}
      />
      <p id={`${fid}-hint`} className={`min-h-4 text-xs ${error ? 'text-rose-300' : 'text-lilac-muted'}`}>
        {error || hint}
      </p>
    </div>
  )
}

/** Native <dialog>: focus trap, Escape and backdrop come from the browser. */
export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      // Ignore the close event fired when the parent itself closed the dialog.
      onClose={() => open && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="dialog-title"
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-plum-card p-7 text-lilac shadow-2xl"
    >
      <div className="flex items-start justify-between">
        <p className={eyebrow}>64 / Club</p>
        <button onClick={onClose} aria-label="Fermer" className="-mr-2 -mt-2 grid size-9 place-items-center rounded-full hover:bg-plum-raised">
          ✕
        </button>
      </div>
      <h2 id="dialog-title" className="mt-5 text-3xl font-bold tracking-tight">
        {title}
      </h2>
      <div className="mt-4 grid gap-4 text-lilac-muted">{children}</div>
    </dialog>
  )
}
