import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Crown, LoaderCircle, X } from 'lucide-react'
import { ratingLabel, type Rating } from '../lib/review'

const variants = {
  primary: 'bg-accent text-ink font-bold hover:brightness-110',
  secondary: 'border border-line text-paper font-medium hover:bg-raised',
  ghost: 'text-mute font-medium hover:text-paper hover:bg-raised',
}
export type Variant = keyof typeof variants

export const btn = (v: Variant = 'primary', size: 'md' | 'lg' = 'md') =>
  `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded transition disabled:opacity-40 disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 ${
    size === 'lg' ? 'h-12 px-5 text-base' : 'h-9 px-3.5'
  } ${variants[v]}`

/** Page title and one-line lead, shared by every page that is not the board. */
export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="border-b border-line pb-5">
      <h1 className="text-3xl font-extrabold leading-none tracking-tight">{title}</h1>
      {children && <p className="mt-2 text-mute">{children}</p>}
    </header>
  )
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 text-lg font-extrabold leading-none tracking-tight" aria-label="Gotham Check, accueil">
      <img src="/logo.png" alt="" className="h-6 w-auto" />
      <span className="whitespace-nowrap max-[400px]:sr-only">Gotham Check</span>
    </Link>
  )
}

const avatarSize = { sm: 'size-7', md: 'size-9', xl: 'size-14', lg: 'size-20' }
const DEFAULT_AVATARS = 20 // files 1.svg to 20.svg in public/avatars

/** Uploaded picture, or one of the default characters, always the same one for a given pseudo. */
export function Avatar({ name, src, size = 'md' }: { name: string; src?: string | null; size?: keyof typeof avatarSize }) {
  let hash = 0
  for (const c of name.toLowerCase()) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
  return <img src={src ?? `/avatars/${(hash % DEFAULT_AVATARS) + 1}.svg`} alt="" aria-hidden className={`shrink-0 rounded-full bg-raised object-cover ${avatarSize[size]}`} />
}

/** Shown wherever something is loading or waiting. */
export function Spinner({ className = 'size-4' }: { className?: string }) {
  return <LoaderCircle aria-hidden className={`shrink-0 animate-spin motion-reduce:animate-none ${className}`} />
}

/** A whole page or list still loading. */
export function Loading() {
  return (
    <p role="status" className="flex items-center gap-2 py-6 text-mute">
      <Spinner />
      Chargement…
    </p>
  )
}

/** Gold gradient on text, kept for ratings. */
export const gold = 'bg-gradient-to-b from-[#f9e29a] via-accent to-[#b8801c] bg-clip-text text-transparent'

/** A rating, always shown the same way: number in gold and the word ELO. The crown marks the higher-rated player of an online game. Sized by the parent's font size. */
export function Elo({ value, crown = false, className = '' }: { value: number; crown?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.25em] whitespace-nowrap font-bold ${className}`} title="Classement ELO">
      {crown && <Crown className="size-[1.05em] shrink-0 text-accent" />}
      <span className={gold}>{value}</span>
      <span className="text-[0.7em] font-semibold tracking-wide text-accent/70">ELO</span>
    </span>
  )
}

/** Move classification badge. */
export function MoveBadge({ rating, className = 'size-4' }: { rating: Rating; className?: string }) {
  return <img src={`/classifications/${rating}.png`} alt={ratingLabel[rating]} title={ratingLabel[rating]} draggable={false} className={`shrink-0 ${className}`} />
}

export function PublicHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link to="/connexion" className={btn('ghost')}>
            Se connecter
          </Link>
          <Link to="/inscription" className={btn('primary')}>
            Créer un compte
          </Link>
        </nav>
      </div>
    </header>
  )
}

/** Required by the subject on every screen: discreet, but always one click away. */
export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Mentions légales" className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute ${className}`}>
      <Link to="/privacy" className="hover:text-paper">
        Privacy Policy
      </Link>
      <Link to="/terms" className="hover:text-paper">
        Terms of Service
      </Link>
    </nav>
  )
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: ReactNode }

export function Field({ label, error, hint, id, ...input }: FieldProps) {
  const fid = id ?? input.name
  return (
    <div className="grid gap-1.5">
      <label htmlFor={fid} className="font-medium">
        {label}
      </label>
      <input
        id={fid}
        aria-invalid={!!error}
        aria-describedby={`${fid}-hint`}
        className={`h-10 rounded border bg-panel px-3 text-paper placeholder:text-mute/60 focus:border-accent focus:outline-none ${
          error ? 'border-danger' : 'border-line'
        }`}
        {...input}
      />
      <p id={`${fid}-hint`} className={`min-h-4 text-xs ${error ? 'text-danger' : 'text-mute'}`}>
        {error || hint}
      </p>
    </div>
  )
}

/** Form feedback line: server error or success. */
export function Status({ error, done }: { error?: string; done?: string }) {
  if (error)
    return (
      <p role="alert" className="text-danger">
        {error}
      </p>
    )
  return done ? (
    <p role="status" className="text-ok">
      {done}
    </p>
  ) : null
}

/** Native <dialog>: focus trap, Escape and backdrop come from the browser. Kept for confirmations only. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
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
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-md border border-line bg-panel p-5 text-paper"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <button onClick={onClose} aria-label="Fermer" className="-mr-1.5 -mt-1 grid size-8 place-items-center rounded text-mute hover:bg-raised hover:text-paper">
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 grid gap-3 text-mute">{children}</div>
    </dialog>
  )
}
