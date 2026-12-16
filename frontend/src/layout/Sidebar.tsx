import { Link, NavLink, useLocation } from 'react-router-dom'
import { LogIn, UserPlus } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { UnreadBadge } from '../chat/components/UnreadBadge'
import { useFriends } from '../friends/FriendsProvider'
import { btn } from '../ui/button'
import { LegalLinks } from './LegalLinks'
import { Logo } from './Logo'
import { isActive, navigation } from './navigation'
import { SidebarUser } from './SidebarUser'

const link = 'flex flex-1 items-center gap-2.5 px-4 py-2 font-medium max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2.5 max-md:text-[11px] md:flex-none'
const active = 'text-paper max-md:shadow-[inset_0_2px_0_var(--color-accent)] md:shadow-[inset_2px_0_0_var(--color-accent)]'
const idle = 'text-mute hover:text-paper'

// Left rail on desktop, bottom bar on phones.
export function Sidebar() {
  const { user } = useAuth()
  const { incoming } = useFriends()
  const { pathname } = useLocation()
  const inGame = pathname === '/partie'

  return (
    <nav
      aria-label="Navigation principale"
      className="z-10 flex border-line bg-ink max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:border-t md:sticky md:top-0 md:h-dvh md:flex-col md:border-r md:py-4"
    >
      <div className="px-4 pb-5 max-md:hidden">
        <Logo />
      </div>
      {navigation
        .filter((item) => user || item.guest)
        .map(({ to, label, icon: Icon }) => (
          // Leaving a game replaces its history entry: going back to it would start a new one.
          <NavLink key={to} to={to} replace={inGame} className={`${link} ${isActive(to, pathname) ? active : idle}`}>
            <Icon className="size-4 shrink-0" />
            <span>{label}</span>
            {to === '/amis' && incoming.length > 0 && (
              <span className="ml-auto text-xs text-accent max-md:hidden" aria-label={`${incoming.length} demandes en attente`}>
                {incoming.length}
              </span>
            )}
            {to === '/messages' && <UnreadBadge />}
          </NavLink>
        ))}
      {!user && (
        <>
          <Link to="/connexion" className={`${link} ${idle} md:hidden`}>
            <LogIn className="size-4 shrink-0" />
            <span>Se connecter</span>
          </Link>
          <Link to="/inscription" className={`${link} text-accent md:hidden`}>
            <UserPlus className="size-4 shrink-0" />
            <span>Créer un compte</span>
          </Link>
        </>
      )}
      <div className="mt-auto px-4 max-md:hidden">
        {user ? (
          <SidebarUser user={user} />
        ) : (
          <div className="grid gap-2">
            <Link to="/inscription" className={btn('primary')}>
              <UserPlus />
              Créer un compte
            </Link>
            <Link to="/connexion" className={btn('secondary')}>
              <LogIn />
              Se connecter
            </Link>
          </div>
        )}
        <LegalLinks className="mt-4" />
      </div>
    </nav>
  )
}
