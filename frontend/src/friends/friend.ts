export type FriendStatus = 'playing' | 'online' | 'offline'
export type Person = { pseudo: string; elo: number; avatar: string | null }
export type Friend = Person & { status: FriendStatus }
export type FriendList = { friends: Friend[]; incoming: Person[]; outgoing: Person[] }

export const statusLabel: Record<FriendStatus, string> = { playing: 'En partie', online: 'En ligne', offline: 'Hors ligne' }
