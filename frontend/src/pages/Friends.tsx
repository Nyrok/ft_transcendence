import AppShell from '../components/AppShell'
import FriendsPanel from '../components/FriendsPanel'
import { PageTitle } from '../components/ui'

export default function Friends() {
  return (
    <AppShell>
      <PageTitle title="Amis" />
      <FriendsPanel />
    </AppShell>
  )
}
