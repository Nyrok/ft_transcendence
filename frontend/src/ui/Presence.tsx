export type Presence = 'playing' | 'online' | 'offline'

export const presenceLabel: Record<Presence, string> = { playing: 'En partie', online: 'En ligne', offline: 'Hors ligne' }
const color: Record<Presence, string> = { online: 'bg-ok', playing: 'bg-accent', offline: 'bg-mute/50' }

export function StatusDot({ status }: { status: Presence }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${color[status]}`} />
}

export function PresenceLabel({ status }: { status: Presence }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-mute">
      <StatusDot status={status} />
      {presenceLabel[status]}
    </span>
  )
}
