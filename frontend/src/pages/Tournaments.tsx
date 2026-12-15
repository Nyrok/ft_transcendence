import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Crown, Flame, LogOut, Play, Plus, Timer, Trophy, UserPlus, Users, Zap } from 'lucide-react'
import AppShell from '../components/AppShell'
import { Segmented } from '../components/Table'
import { Avatar, Field, PageTitle, Status, btn } from '../components/ui'
import { api } from '../lib/auth'
import { cadenceLabel, cadences } from '../lib/data'

type Status = 'open' | 'running' | 'done'
type Summary = { id: number; name: string; cadence: string; size: number; status: Status; winner: string | null; players: number; joined: boolean }
type Match = { id: number; round: number; slot: number; a: string | null; b: string | null; winner: string | null; mine: boolean }
type Detail = Omit<Summary, 'players'> & { creator: string; players: { pseudo: string; elo: number; avatar: string | null }[]; matches: Match[] }

const CADENCE_ICON = { bullet: Zap, blitz: Flame, rapide: Timer }
const statusLabel: Record<Status, string> = { open: 'Inscriptions ouvertes', running: 'En cours', done: 'Terminé' }
/** How often an open page asks the server for news. */
const POLL_MS = 4000

function Facts({ t, players }: { t: { cadence: string; size: number; status: Status }; players: number }) {
  const Icon = CADENCE_ICON[t.cadence as keyof typeof CADENCE_ICON] ?? Timer
  return (
    <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-mute">
      <li className="flex items-center gap-1.5">
        <Icon className="size-3.5" />
        {cadenceLabel(t.cadence)}
      </li>
      <li className="flex items-center gap-1.5">
        <Users className="size-3.5" />
        {players}/{t.size} joueurs
      </li>
      <li className={t.status === 'running' ? 'text-accent' : ''}>{statusLabel[t.status]}</li>
    </ul>
  )
}

export function Tournaments() {
  const navigate = useNavigate()
  const [list, setList] = useState<Summary[] | null>(null)
  const [name, setName] = useState('')
  const [cadence, setCadence] = useState<(typeof cadences)[number]['id']>('rapide')
  const [size, setSize] = useState<'4' | '8'>('4')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const load = () => api<Summary[]>('/api/tournaments').then(setList, () => setList((l) => l ?? []))
    load()
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    return () => clearInterval(timer)
  }, [])

  async function create(e: FormEvent) {
    e.preventDefault()
    const clean = name.trim()
    if (clean.length < 3 || clean.length > 40) return setError('Le nom doit faire entre 3 et 40 caractères.')
    setPending(true)
    setError('')
    try {
      const t = await api<Detail>('/api/tournaments', { name: clean, cadence, size: +size })
      navigate(`/tournois/${t.id}`)
    } catch (err) {
      setError((err as Error).message)
      setPending(false)
    }
  }

  return (
    <AppShell>
      <PageTitle title="Tournois">Élimination directe à 4 ou 8 joueurs. Un tournoi démarre dès qu’il est complet.</PageTitle>

      <ul>
        {list?.map((t) => (
          <li key={t.id}>
            <Link to={`/tournois/${t.id}`} className="flex items-center gap-3 border-b border-line py-3.5 hover:bg-raised/50">
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold">
                  {t.name}
                  {t.joined && <span className="ml-2 text-xs font-medium text-accent">inscrit</span>}
                </h2>
                <Facts t={t} players={t.players} />
              </div>
              {t.winner && (
                <span className="flex items-center gap-1.5 font-medium">
                  <Crown className="size-4 text-accent" />
                  {t.winner}
                </span>
              )}
              <ChevronRight className="size-4 shrink-0 text-mute" />
            </Link>
          </li>
        ))}
        {list?.length === 0 && <li className="border-b border-line py-5 text-mute">Aucun tournoi pour l’instant, créez le premier ci-dessous.</li>}
      </ul>

      <form onSubmit={create} noValidate className="mt-8 grid gap-3 sm:max-w-md">
        <h2 className="flex items-center gap-2 font-semibold">
          <Plus className="size-4 text-mute" />
          Créer un tournoi
        </h2>
        <Field label="Nom" name="tournament-name" maxLength={40} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        <Segmented label="Cadence" value={cadence} onChange={setCadence} options={cadences.map((c) => ({ id: c.id, label: `${c.minutes} min${c.inc ? ` + ${c.inc} s` : ''}`, sub: c.name, icon: CADENCE_ICON[c.id] }))} />
        <Segmented
          label="Nombre de joueurs"
          value={size}
          onChange={setSize}
          options={[
            { id: '4', label: '4 joueurs', sub: '2 tours' },
            { id: '8', label: '8 joueurs', sub: '3 tours' },
          ]}
        />
        <Status error={error} />
        <button className={`${btn('primary')} justify-self-start`} disabled={pending}>
          <Trophy />
          Créer et m’inscrire
        </button>
      </form>
    </AppShell>
  )
}

const roundName = (matches: number) => (matches === 1 ? 'Finale' : matches === 2 ? 'Demi-finales' : 'Quarts de finale')

function Seat({ name, won, lost, avatar }: { name: string | null; won: boolean; lost: boolean; avatar?: string | null }) {
  return (
    <div className={`flex h-10 items-center gap-2 px-2.5 ${lost ? 'text-mute' : ''}`}>
      {name ? <Avatar name={name} src={avatar} size="sm" /> : <span className="size-7 shrink-0 rounded-full bg-raised" />}
      <span className={`min-w-0 flex-1 truncate ${won ? 'font-semibold' : name ? 'font-medium' : 'text-mute'}`}>{name ?? 'À déterminer'}</span>
      {won && <Crown className="size-4 shrink-0 text-accent" aria-label="Vainqueur du match" />}
    </div>
  )
}

export function Tournament() {
  const id = Number(useParams().id)
  const [t, setT] = useState<Detail | null | undefined>(undefined) // null = not found
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const load = () => api<Detail>(`/api/tournaments/detail?id=${id}`).then(setT, () => setT((old) => old ?? null))
    load()
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    return () => clearInterval(timer)
  }, [id])

  async function act(path: 'join' | 'leave') {
    setPending(true)
    setError('')
    try {
      setT(await api<Detail | null>(`/api/tournaments/${path}`, { id }))
    } catch (err) {
      setError((err as Error).message)
    }
    setPending(false)
  }

  if (t === undefined) return <AppShell>{null}</AppShell>
  if (t === null)
    return (
      <AppShell>
        <PageTitle title="Tournoi introuvable">Il a peut-être été supprimé parce que plus personne n’y était inscrit.</PageTitle>
        <Link to="/tournois" className={`${btn('secondary')} mt-5`}>
          Voir les tournois
        </Link>
      </AppShell>
    )

  const avatar = (name: string | null) => t.players.find((p) => p.pseudo === name)?.avatar
  const rounds = [...new Set(t.matches.map((m) => m.round))].map((r) => t.matches.filter((m) => m.round === r))
  const missing = t.size - t.players.length

  return (
    <AppShell>
      <PageTitle title={t.name}>Créé par {t.creator}</PageTitle>
      <div className="border-b border-line pb-4 pt-3">
        <Facts t={t} players={t.players.length} />
      </div>

      {t.winner && (
        <p className="mt-5 flex items-center gap-3 rounded-md bg-panel px-4 py-3.5 text-base">
          <Trophy className="size-6 shrink-0 text-accent" />
          <span>
            <b className="font-semibold">{t.winner}</b> remporte le tournoi.
          </span>
        </p>
      )}

      {t.status === 'open' ? (
        <>
          <p className="mt-5 text-mute">
            {missing > 1 ? `Il manque ${missing} joueurs` : 'Il manque 1 joueur'} pour que le tournoi démarre. Le tirage des matchs se fait à ce moment-là.
          </p>
          <ul className="mt-3">
            {t.players.map((p) => (
              <li key={p.pseudo} className="flex items-center gap-3 border-b border-line py-2.5">
                <Avatar name={p.pseudo} src={p.avatar} size="sm" />
                <span className="flex-1 truncate font-medium">{p.pseudo}</span>
                <span className="text-xs text-mute">{p.elo.toLocaleString('fr-FR')}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center gap-3">
            <button className={btn(t.joined ? 'secondary' : 'primary')} disabled={pending} onClick={() => act(t.joined ? 'leave' : 'join')}>
              {t.joined ? <LogOut /> : <UserPlus />}
              {t.joined ? 'Me désinscrire' : 'M’inscrire'}
            </button>
            <Status error={error} />
          </div>
        </>
      ) : (
        <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
          {rounds.map((round) => (
            <section key={round[0].round} className="flex min-w-48 flex-1 flex-col">
              <h2 className="mb-2 text-xs font-medium text-mute">{roundName(round.length)}</h2>
              <ol className="flex flex-1 flex-col justify-around gap-3">
                {round.map((m) => (
                  <li key={m.id} className={`divide-y divide-line rounded-md bg-panel ${m.mine ? 'ring-1 ring-accent' : ''}`}>
                    <Seat name={m.a} avatar={avatar(m.a)} won={!!m.winner && m.winner === m.a} lost={!!m.winner && m.winner !== m.a} />
                    <Seat name={m.b} avatar={avatar(m.b)} won={!!m.winner && m.winner === m.b} lost={!!m.winner && m.winner !== m.b} />
                    {m.mine && (
                      <Link to={`/partie?mode=online&cadence=${t.cadence}&match=${m.id}&tournoi=${t.id}`} className={`${btn('primary')} w-full rounded-t-none`}>
                        <Play />
                        Jouer mon match
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
      {t.status === 'running' && <p className="mt-4 text-xs text-mute">Un match nul ne qualifie personne, il est rejoué. Les matchs comptent pour le classement ELO.</p>}
    </AppShell>
  )
}
