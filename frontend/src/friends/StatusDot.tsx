import type { FriendStatus } from './friend'

const color: Record<FriendStatus, string> = { online: 'bg-ok', playing: 'bg-accent', offline: 'bg-mute/50' }

export function StatusDot({ status }: { status: FriendStatus }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${color[status]}`} />
}
