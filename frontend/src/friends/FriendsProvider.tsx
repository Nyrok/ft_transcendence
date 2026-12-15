import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { request } from '../api/request'
import { useAuth } from '../auth/AuthProvider'
import type { FriendList } from './friend'

type Action = (pseudo: string) => Promise<void>
type Friends = FriendList & { request: Action; accept: Action; remove: Action }

const POLL_MS = 10_000
const empty: FriendList = { friends: [], incoming: [], outgoing: [] }
const FriendsContext = createContext<Friends>(null!)

export const useFriends = () => useContext(FriendsContext)

export function FriendsProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState(empty)
  const loggedIn = !!useAuth().user
  const load = useCallback(() => request<FriendList>('/api/friends').then(setList, () => {}), [])

  useEffect(() => {
    if (!loggedIn) return setList(empty)
    load()
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    addEventListener('focus', load)
    return () => {
      clearInterval(timer)
      removeEventListener('focus', load)
    }
  }, [load, loggedIn])

  const action = (name: string): Action => (pseudo) => request<FriendList>(`/api/friends/${name}`, { pseudo }).then(setList)
  return <FriendsContext.Provider value={{ ...list, request: action('request'), accept: action('accept'), remove: action('remove') }}>{children}</FriendsContext.Provider>
}
