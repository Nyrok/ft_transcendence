import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthPage } from './auth/AuthPage'
import { ChatPage } from './chat/pages/ChatPage'
import { AnalyticsPage } from './data/pages/AnalyticsPage'
import { RequireAuth } from './auth/RequireAuth'
import { DesignPage } from './design/DesignPage'
import { FriendsPage } from './friends/FriendsPage'
import { GamePage } from './game/GamePage'
import { PlayPage } from './game/PlayPage'
import { HomePage } from './home/HomePage'
import { LeaderboardPage } from './leaderboard/LeaderboardPage'
import { LegalPage } from './legal/LegalPage'
import { PlayerPage } from './players/pages/PlayerPage'
import { ProfilePage } from './profile/ProfilePage'
import { TournamentPage } from './tournaments/TournamentPage'
import { TournamentsPage } from './tournaments/TournamentsPage'

const guest = { guest: true }

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/connexion" element={<AuthPage mode="login" />} />
      <Route path="/inscription" element={<AuthPage mode="signup" />} />
      <Route path="/jouer" element={<RequireAuth {...guest}><PlayPage /></RequireAuth>} />
      <Route path="/partie" element={<RequireAuth {...guest}><GamePage /></RequireAuth>} />
      <Route path="/privacy" element={<RequireAuth {...guest}><LegalPage page="privacy" /></RequireAuth>} />
      <Route path="/terms" element={<RequireAuth {...guest}><LegalPage page="terms" /></RequireAuth>} />
      <Route path="/design" element={<RequireAuth guest><DesignPage /></RequireAuth>} />
      <Route path="/classement" element={<RequireAuth><LeaderboardPage /></RequireAuth>} />
      <Route path="/tournois" element={<RequireAuth><TournamentsPage /></RequireAuth>} />
      <Route path="/tournois/:id" element={<RequireAuth><TournamentPage /></RequireAuth>} />
      <Route path="/statistiques" element={<RequireAuth><AnalyticsPage /></RequireAuth>} />
      <Route path="/amis" element={<RequireAuth><FriendsPage /></RequireAuth>} />
      <Route path="/messages" element={<RequireAuth><ChatPage /></RequireAuth>} />
      <Route path="/messages/:pseudo" element={<RequireAuth><ChatPage /></RequireAuth>} />
      <Route path="/joueurs/:pseudo" element={<RequireAuth><PlayerPage /></RequireAuth>} />
      <Route path="/profil" element={<RequireAuth><ProfilePage /></RequireAuth>} />
      <Route path="/lobby" element={<Navigate to="/jouer" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
