import { LogOut, UserPlus } from 'lucide-react'
import { request } from '../api/request'
import { PersonRow } from '../friends/PersonRow'
import { btn } from '../ui/button'
import { Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { useAction } from '../ui/useAction'
import type { Detail } from './tournament'

export function Registration({ tournament, onChange }: { tournament: Detail; onChange: (tournament: Detail | null) => void }) {
  const { pending, error, run } = useAction()
  const missing = tournament.size - tournament.players.length
  const toggle = () => run(async () => onChange(await request<Detail | null>(`/api/tournaments/${tournament.joined ? 'leave' : 'join'}`, { id: tournament.id })))

  return (
    <>
      <p className="mt-5 text-mute">{missing > 1 ? `Il manque ${missing} joueurs.` : 'Il manque 1 joueur.'}</p>
      <ul className="mt-3">
        {tournament.players.map((player) => (
          <PersonRow key={player.pseudo} person={player}>
            {null}
          </PersonRow>
        ))}
      </ul>
      <div className="mt-5 flex items-center gap-3">
        <button className={btn(tournament.joined ? 'secondary' : 'primary')} disabled={pending} onClick={toggle}>
          {pending ? <Spinner /> : tournament.joined ? <LogOut /> : <UserPlus />}
          {tournament.joined ? 'Me désinscrire' : 'M’inscrire'}
        </button>
        <Status error={error} />
      </div>
    </>
  )
}
