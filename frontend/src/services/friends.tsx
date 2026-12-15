import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, useAuth } from '../lib/auth'

export type FriendStatus = 'playing' | 'online' | 'offline'
export type FriendRequest = { pseudo: string; elo: number; avatar: string | null }
export type Friend = FriendRequest & { status: FriendStatus }
export type FriendList = { friends: Friend[]; incoming: FriendRequest[]; outgoing: FriendRequest[] }

export const statusLabel: Record<FriendStatus, string> = {
  playing: 'En partie',
  online: 'En ligne',
  offline: 'Hors ligne',
}

/** How often the friend list and their online status are refreshed. */
const POLL_MS = 10_000

type Friends = FriendList & {
  request: (pseudo: string) => Promise<void>
  accept: (pseudo: string) => Promise<void>
  remove: (pseudo: string) => Promise<void>
}

const empty: FriendList = { friends: [], incoming: [], outgoing: [] }
const FriendsContext = createContext<Friends>(null!)

/** Keeps the friend list in sync with the backend while the user is logged in. */
export function FriendsProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<FriendList>(empty)
  const logged = !!useAuth().user
  const load = useCallback(() => api<FriendList>('/api/friends').then(setList, () => {}), [])

  useEffect(() => {
    if (!logged) return setList(empty)
    load()
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    addEventListener('focus', load)
    return () => {
      clearInterval(timer)
      removeEventListener('focus', load)
    }
  }, [load, logged])

  // Each action returns the updated list. Errors are thrown for the caller to show.
  const call = (path: string) => (pseudo: string) => api<FriendList>(`/api/friends/${path}`, { pseudo }).then(setList)

  return (
    <FriendsContext.Provider value={{ ...list, request: call('request'), accept: call('accept'), remove: call('remove') }}>
      {children}
    </FriendsContext.Provider>
  )
}

export const useFriends = () => useContext(FriendsContext)
