import { request } from '../../api/request'
import type { GameRecord, User } from '../../auth/user'
import type { Presence } from '../../ui/Presence'

export type Friendship = 'friends' | 'incoming' | 'outgoing' | 'none'

export type PlayerProfile = {
  pseudo: string
  elo: number
  avatar: string | null
  since: string // YYYY-MM-DD
  status: Presence
  friendship: Friendship | null // null on your own profile
  stats: User['stats']
  history: GameRecord[]
  progression: User['progression']
  achievements: User['achievements']
}

export const getPlayer = (pseudo: string) => request<PlayerProfile>(`/api/players/${encodeURIComponent(pseudo)}`)

export const memberSince = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
