import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { LogIn, LogOut, Medal, Swords, Trophy, User, UserPlus, Users } from 'lucide-react'
import { Avatar, Elo, LegalLinks, Logo, btn } from './ui'
import { useAuth } from '../lib/auth'
import { FriendsProvider, useFriends } from '../services/friends'

const items = [
  { to: '/jouer', label: 'Jouer', icon: Swords, guest: true },
  { to: '/classement', label: 'Classement', icon: Trophy },
  { to: '/tournois', label: 'Tournois', icon: Medal },
  { to: '/amis', label: 'Amis', icon: Users },
  { to: '/profil', label: 'Profil', icon: User },
]

/** Friends are loaded once for every page of a logged-in user (sidebar count and friends page). */
export default function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <FriendsProvider>
      <div className="min-h-dvh md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
        <Sidebar />
        <main className={wide ? 'min-w-0 max-md:pb-20' : 'mx-auto w-full max-w-3xl px-5 py-8 max-md:pb-24'}>
          {children}
          {/* Phones have no rail: the links close every page instead. */}
          <LegalLinks className={`md:hidden ${wide ? 'px-3 py-4' : 'mt-8'}`} />
        </main>
      </div>
    </FriendsProvider>
  )
}

/** Left rail on desktop, bottom bar on phones. A guest only gets "Jouer" and the way to an account. */
function Sidebar() {
  const { user, logout } = useAuth()
  const { incoming } = useFriends()
  const { pathname } = useLocation()
  const inGame = pathname === '/partie'
  const link = 'flex flex-1 items-center gap-2.5 px-4 py-2 font-medium max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2.5 max-md:text-[11px] md:flex-none'
  return (
    <nav
      aria-label="Navigation principale"
      className="z-10 flex border-line bg-ink max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:border-t md:sticky md:top-0 md:h-dvh md:flex-col md:border-r md:py-4"
    >
      <div className="px-4 pb-5 max-md:hidden">
        <Logo />
      </div>
      {items
        .filter((i) => user || i.guest)
        .map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            // Leaving a game replaces its entry: going back to /partie would start a new one.
            replace={inGame}
            className={({ isActive }) =>
              `${link} ${
                isActive || (inGame && to === '/jouer') || (to === '/tournois' && pathname.startsWith('/tournois'))
                  ? 'text-paper max-md:shadow-[inset_0_2px_0_var(--color-accent)] md:shadow-[inset_2px_0_0_var(--color-accent)]'
                  : 'text-mute hover:text-paper'
              }`
            }
          >
            <Icon className="size-4 shrink-0" />
            <span>{label}</span>
            {to === '/amis' && incoming.length > 0 && (
              <span className="ml-auto text-xs text-accent max-md:hidden" aria-label={`${incoming.length} demandes en attente`}>
                {incoming.length}
              </span>
            )}
          </NavLink>
        ))}
      {!user && (
        <>
          <Link to="/connexion" className={`${link} text-mute hover:text-paper md:hidden`}>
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
          <div className="flex items-center gap-2.5">
            <Avatar name={user.pseudo} src={user.avatar} size="sm" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate font-semibold">{user.pseudo}</p>
              <Elo value={user.elo} className="text-xs" />
            </div>
            <button onClick={logout} aria-label="Se déconnecter" title="Se déconnecter" className="grid size-8 place-items-center rounded text-mute hover:bg-raised hover:text-paper">
              <LogOut className="size-4" />
            </button>
          </div>
        ) : (
          <div className="grid gap-2">
            <Link to="/inscription" className={`${btn('primary')} whitespace-nowrap`}>
              <UserPlus />
              Créer un compte
            </Link>
            <Link to="/connexion" className={`${btn('secondary')} whitespace-nowrap`}>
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
