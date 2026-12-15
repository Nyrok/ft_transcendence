import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import { RequireAuth, useAuth } from './lib/auth'
import Home from './pages/Home'
import Auth from './pages/Auth'
import Play from './pages/Play'
import Game from './pages/Game'
import Legal from './pages/Legal'
import Profile from './pages/Profile'
import Friends from './pages/Friends'
import Leaderboard from './pages/Leaderboard'
import { Tournament, Tournaments } from './pages/Tournaments'

/** A guest may only play the AI; everything else needs an account. */
function GameRoute() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  return !user && params.get('mode') !== 'ia' ? <Navigate to="/connexion" replace /> : <Game />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/connexion" element={<Auth mode="login" />} />
      <Route path="/inscription" element={<Auth mode="signup" />} />
      {/* Guests can set up and play a game against the AI. */}
      <Route path="/jouer" element={<RequireAuth guest><Play /></RequireAuth>} />
      <Route path="/partie" element={<RequireAuth guest><GameRoute /></RequireAuth>} />
      <Route path="/classement" element={<RequireAuth><Leaderboard /></RequireAuth>} />
      <Route path="/tournois" element={<RequireAuth><Tournaments /></RequireAuth>} />
      <Route path="/tournois/:id" element={<RequireAuth><Tournament /></RequireAuth>} />
      <Route path="/amis" element={<RequireAuth><Friends /></RequireAuth>} />
      <Route path="/profil" element={<RequireAuth><Profile /></RequireAuth>} />
      <Route path="/privacy" element={<RequireAuth guest><Legal page="privacy" /></RequireAuth>} />
      <Route path="/terms" element={<RequireAuth guest><Legal page="terms" /></RequireAuth>} />
      <Route path="/lobby" element={<Navigate to="/jouer" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
