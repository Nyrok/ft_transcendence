import { Award, Check, Crown, Flame, GraduationCap, Hash, Medal, Play, Repeat, Timer, Users, type LucideIcon } from 'lucide-react'
import type { Achievement } from '../auth/user'

const icons: Record<string, LucideIcon> = {
  'first-game': Play,
  'ten-games': Repeat,
  'first-win': Check,
  streak: Flame,
  mate: Hash,
  'quick-mate': Timer,
  elo: Crown,
  tournament: Medal,
  friends: Users,
  coach: GraduationCap,
}

export function Achievements({ achievements }: { achievements: Achievement[] }) {
  const unlocked = achievements.filter((achievement) => achievement.unlocked).length
  return (
    <section aria-labelledby="achievements" className="border-b border-line py-6">
      <h2 id="achievements" className="flex items-center gap-2 font-semibold">
        <Award className="size-4 text-mute" />
        Succès
        <span className="text-xs font-normal text-mute">
          {unlocked}/{achievements.length}
        </span>
      </h2>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {achievements.map(({ id, title, description, target, current, unlocked }) => {
          const Icon = icons[id] ?? Award
          return (
            <li key={id} className={`flex min-w-0 items-center gap-3 rounded-md bg-panel px-3 py-2.5 ${unlocked ? '' : 'text-mute'}`}>
              <span className={`grid size-9 shrink-0 place-items-center rounded-full ${unlocked ? 'bg-accent text-ink' : 'bg-raised'}`}>
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate font-semibold ${unlocked ? 'text-paper' : ''}`}>{title}</span>
                <span className="block truncate text-xs">{description}</span>
              </span>
              {!unlocked && target > 1 && (
                <span className="shrink-0 text-xs">
                  {current}/{target}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
