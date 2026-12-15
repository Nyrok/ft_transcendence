import { Link } from 'react-router-dom'
import { btn } from '../ui/button'
import { Logo } from './Logo'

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
