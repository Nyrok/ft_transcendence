import { CircleX, Handshake, Trophy } from 'lucide-react'
import type { User } from '../auth/user'

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`

export function Record({ stats }: { stats: User['stats'] }) {
  const lines = [
    { icon: Trophy, color: 'text-ok', text: plural(stats.wins, 'victoire') },
    { icon: Handshake, color: '', text: plural(stats.draws, 'nulle') },
    { icon: CircleX, color: 'text-danger', text: plural(stats.losses, 'défaite') },
  ]
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1">
      {lines.map(({ icon: Icon, color, text }) => (
        <span key={text} className="flex items-center gap-1.5">
          <Icon className={`size-4 ${color}`} />
          {text}
        </span>
      ))}
    </span>
  )
}
