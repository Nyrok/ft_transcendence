import type { Presence } from '../ui/Presence'

export type Person = { pseudo: string; elo: number; avatar: string | null }
export type Friend = Person & { status: Presence }
export type FriendList = { friends: Friend[]; incoming: Person[]; outgoing: Person[] }
