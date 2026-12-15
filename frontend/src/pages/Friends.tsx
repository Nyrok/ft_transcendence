import AppShell from '../components/AppShell'
import FriendsPanel from '../components/FriendsPanel'
import { PageTitle } from '../components/ui'

export default function Friends() {
  return (
    <AppShell>
      <PageTitle title="Amis">Ajoutez un joueur avec son pseudo, il apparaîtra ici quand il aura accepté.</PageTitle>
      <FriendsPanel />
    </AppShell>
  )
}
