export const MEDALS = [
  { label: 'or', color: '#e2b23c' },
  { label: 'argent', color: '#b9bcc4' },
  { label: 'bronze', color: '#c0825a' },
]

export function Rank({ rank, large = false }: { rank: number; large?: boolean }) {
  const medal = MEDALS[rank - 1]
  return (
    <span
      style={medal && { background: medal.color }}
      className={`grid shrink-0 place-items-center rounded font-extrabold ${large ? 'size-12 text-2xl' : 'size-9 text-base'} ${medal ? 'text-ink' : 'bg-raised text-mute'}`}
    >
      {rank}
    </span>
  )
}
