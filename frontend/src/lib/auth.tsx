import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

export type GameRecord = {
  id: number
  opponent: string
  cadence: string
  reason: string
  date: string
  result: 'win' | 'loss' | 'draw'
  delta: number
}

export type User = {
  id: number
  pseudo: string
  email: string
  elo: number
  avatar: string | null // null = default avatar (the initial)
  stats: { games: number; wins: number; draws: number; losses: number; best: number }
  history: GameRecord[]
}

type Auth = {
  user: User | null | undefined // undefined while the session is being checked
  /** `id` is a pseudo or an email. */
  login: (id: string, password: string) => Promise<void>
  signup: (pseudo: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  setUser: (user: User) => void
}

/** JSON call to the backend. Throws an Error carrying the server message. */
export async function api<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? 'Serveur injoignable, réessayez.')
  return data
}

const AuthContext = createContext<Auth>(null!)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const refresh = () => api<User | null>('/api/me').then(setUser, () => setUser(null))
  useEffect(() => void refresh(), [])

  return (
    <AuthContext.Provider
      value={{
        user,
        refresh,
        setUser,
        login: (id, password) => api<User>('/api/login', { pseudo: id, password }).then(setUser),
        signup: (pseudo, email, password) => api<User>('/api/signup', { pseudo, email, password }).then(setUser),
        logout: () => api<void>('/api/logout', {}).finally(() => setUser(null)),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

/** Waits for the session check. With `guest`, visitors without an account get in too. */
export function RequireAuth({ children, guest = false }: { children: ReactNode; guest?: boolean }) {
  const { user } = useAuth()
  if (user === undefined) return null
  return user || guest ? children : <Navigate to="/connexion" replace />
}

// Same rules are enforced by the backend (backend/src/db.ts).
export const rules = {
  pseudo: (v: string) => (/^[A-Za-z0-9_]{3,20}$/.test(v) ? '' : '3 à 20 caractères : lettres, chiffres ou _'),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Adresse email invalide'),
  password: (v: string) => (v.length >= 8 && /\d/.test(v) ? '' : '8 caractères minimum, dont 1 chiffre'),
}
