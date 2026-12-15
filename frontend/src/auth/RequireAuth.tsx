import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthProvider'

export function RequireAuth({ children, guest = false }: { children: ReactNode; guest?: boolean }) {
  const { user } = useAuth()
  if (user === undefined) return null
  return user || guest ? children : <Navigate to="/connexion" replace />
}
