import { LogOut } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import type { User } from '../auth/user'
import { Avatar } from '../ui/Avatar'
import { Elo } from '../ui/Elo'

export function SidebarUser({ user }: { user: User }) {
  const { logout } = useAuth()
  return (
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
  )
}
