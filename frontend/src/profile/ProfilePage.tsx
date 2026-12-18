import { LogOut } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { AppShell } from '../layout/AppShell'
import { PageTitle } from '../layout/PageTitle'
import { btn } from '../ui/button'
import { Achievements } from './Achievements'
import { AvatarSection } from './AvatarSection'
import { DataSection } from './DataSection'
import { DeleteAccountSection } from './DeleteAccountSection'
import { Figures } from './Figures'
import { GameHistory } from './GameHistory'
import { InfoSection } from './InfoSection'
import { PasswordSection } from './PasswordSection'
import { Progression } from './Progression'
import { Record } from './Record'

export function ProfilePage() {
  const { user, logout } = useAuth()
  if (!user) return null
  return (
    <AppShell>
      <PageTitle title={user.pseudo}>
        <Record stats={user.stats} />
      </PageTitle>
      <Figures elo={user.elo} stats={user.stats} />
      <Progression {...user.progression} />
      <Achievements achievements={user.achievements} />
      <GameHistory games={user.history} />
      <AvatarSection user={user} />
      <InfoSection user={user} />
      <PasswordSection user={user} />
      <DataSection />
      <DeleteAccountSection user={user} />
      <button className={`${btn('secondary')} mt-6`} onClick={logout}>
        <LogOut />
        Se déconnecter
      </button>
    </AppShell>
  )
}
