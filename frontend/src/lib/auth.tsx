import { createContext, useContext, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

export type User = { pseudo: string; email?: string; elo: number }

type Auth = {
  user: User | null
  login: (pseudo: string) => void
  signup: (pseudo: string, email: string) => void
  logout: () => void
}

const AuthContext = createContext<Auth>(null!)
const KEY = '64.user'

// TODO: session mock in localStorage, replace with the backend session/JWT (P4) once the API exists.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  const save = (u: User | null) => {
    if (u) localStorage.setItem(KEY, JSON.stringify(u))
    else localStorage.removeItem(KEY)
    setUser(u)
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        login: (pseudo) => save({ pseudo, elo: 1248 }),
        signup: (pseudo, email) => save({ pseudo, email, elo: 1200 }),
        logout: () => save(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

export function RequireAuth({ children }: { children: ReactNode }) {
  return useAuth().user ? children : <Navigate to="/connexion" replace />
}

// Same rules must be enforced by the backend.
export const rules = {
  pseudo: (v: string) => (/^[A-Za-z0-9_]{3,20}$/.test(v) ? '' : '3 à 20 caractères : lettres, chiffres ou _'),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Adresse email invalide'),
  password: (v: string) => (v.length >= 8 && /\d/.test(v) ? '' : '8 caractères minimum, dont 1 chiffre'),
}
