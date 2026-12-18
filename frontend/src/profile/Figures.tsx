import type { User } from '../auth/user'
import { gold } from '../ui/Elo'

export function Figures({ elo, stats }: Pick<User, 'elo' | 'stats'>) {
  const { games, wins, best } = stats
  const figures = [
    { value: elo, label: 'ELO', rating: true },
    { value: best, label: 'Meilleur ELO', rating: true },
    { value: games, label: 'Parties' },
    { value: `${games ? Math.round((wins / games) * 100) : 0} %`, label: 'Victoires' },
  ]
  return (
    <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
      {figures.map(({ value, label, rating }) => (
        <div key={label} className="py-5">
          <dd className={`text-4xl font-extrabold leading-none tracking-tight ${rating ? `inline-block ${gold}` : ''}`}>{value}</dd>
          <dt className="mt-1.5 text-xs text-mute">{label}</dt>
        </div>
      ))}
    </dl>
  )
}
