import { Link } from 'react-router-dom'

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 text-lg font-extrabold leading-none tracking-tight" aria-label="Gotham Check, accueil">
      <img src="/logo.png" alt="" className="h-6 w-auto" />
      <span className="whitespace-nowrap max-[400px]:sr-only">Gotham Check</span>
    </Link>
  )
}
