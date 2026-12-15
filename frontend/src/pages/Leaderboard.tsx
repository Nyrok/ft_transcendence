import { useEffect, useState } from 'react'
import { Trophy } from 'lucide-react'
import AppShell from '../components/AppShell'
import { Avatar, PageTitle } from '../components/ui'
import { api, useAuth } from '../lib/auth'

type Row = { pseudo: string; elo: number; avatar: string | null }

const MEDALS = [
  { label: 'Or', color: '#e2b23c' },
  { label: 'Argent', color: '#b9bcc4' },
  { label: 'Bronze', color: '#c0825a' },
]

/** Rank in a square, in the medal colour for the first three. */
function Rank({ n, large = false }: { n: number; large?: boolean }) {
  const medal = MEDALS[n - 1]
  return (
    <span
      style={medal && { background: medal.color }}
      className={`grid shrink-0 place-items-center rounded font-extrabold ${large ? 'size-12 text-2xl' : 'size-9 text-base'} ${medal ? 'text-ink' : 'bg-raised text-mute'}`}
    >
      {n}
    </span>
  )
}

export default function Leaderboard() {
  const { user } = useAuth()
  const [rows, setRows] = useState<Row[] | null>(null)
  useEffect(() => void api<Row[]>('/api/leaderboard').then(setRows, () => setRows([])), [])
  const me = (p: Row) => p.pseudo === user!.pseudo
  // Podium order: second, first, third.
  const podium = [1, 0, 2].filter((i) => rows && rows[i])

  return (
    <AppShell>
      <PageTitle title="Classement">Les vingt meilleurs joueurs, classés d’après leurs parties en ligne.</PageTitle>

      <ol className="mt-6 grid grid-cols-3 items-end gap-2">
        {podium.map((i) => {
          const p = rows![i]
          return (
            <li key={p.pseudo} className={`relative grid min-w-0 justify-items-center gap-2 rounded-md bg-panel px-2 ${i === 0 ? 'py-8' : 'py-5'} ${me(p) ? 'ring-1 ring-accent' : ''}`}>
              <Trophy className="absolute right-2.5 top-2.5 size-4" style={{ color: MEDALS[i].color }} aria-label={`Trophée ${MEDALS[i].label.toLowerCase()}`} />
              <Rank n={i + 1} large={i === 0} />
              <Avatar name={p.pseudo} src={p.avatar} size={i === 0 ? 'lg' : 'xl'} />
              <p className="max-w-full truncate font-semibold">{p.pseudo}</p>
              <p className={`font-extrabold leading-none tracking-tight text-accent ${i === 0 ? 'text-3xl' : 'text-2xl'}`}>{p.elo.toLocaleString('fr-FR')}</p>
            </li>
          )
        })}
      </ol>

      <ol start={4} className="mt-2 grid gap-2">
        {rows?.slice(3).map((p, i) => (
          <li key={p.pseudo} className={`flex items-center gap-3 rounded-md bg-panel px-3 py-2.5 ${me(p) ? 'ring-1 ring-accent' : ''}`}>
            <Rank n={i + 4} />
            <Avatar name={p.pseudo} src={p.avatar} />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.pseudo}</span>
            <span className="text-xl font-extrabold tracking-tight text-accent">{p.elo.toLocaleString('fr-FR')}</span>
          </li>
        ))}
      </ol>
      {rows?.length === 0 && <p className="py-5 text-mute">Le classement est indisponible pour l’instant.</p>}
    </AppShell>
  )
}
