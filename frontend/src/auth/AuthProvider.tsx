import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { request } from '../api/request'
import type { User } from './user'

type Auth = {
  user: User | null | undefined // undefined while the session is being checked
  login: (id: string, password: string) => Promise<void>
  signup: (pseudo: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<Auth>(null!)

export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const refresh = () => request<User | null>('/api/me').then(setUser, () => setUser(null))
  useEffect(() => void refresh(), [])

  const auth: Auth = {
    user,
    refresh,
    setUser,
    login: (id, password) => request<User>('/api/login', { pseudo: id, password }).then(setUser),
    signup: (pseudo, email, password) => request<User>('/api/signup', { pseudo, email, password }).then(setUser),
    logout: () => request<void>('/api/logout', {}).finally(() => setUser(null)),
  }
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}
