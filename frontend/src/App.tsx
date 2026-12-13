import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from './lib/auth'
import Home from './pages/Home'
import Auth from './pages/Auth'
import Lobby from './pages/Lobby'
import Game from './pages/Game'
import Legal from './pages/Legal'
import Profile from './pages/Profile'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/connexion" element={<Auth mode="login" />} />
      <Route path="/inscription" element={<Auth mode="signup" />} />
      <Route path="/lobby" element={<RequireAuth><Lobby /></RequireAuth>} />
      <Route path="/partie" element={<RequireAuth><Game /></RequireAuth>} />
      <Route path="/profil" element={<RequireAuth><Profile /></RequireAuth>} />
      <Route path="/privacy" element={<Legal page="privacy" />} />
      <Route path="/terms" element={<Legal page="terms" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
