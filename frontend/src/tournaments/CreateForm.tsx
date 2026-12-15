import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trophy } from 'lucide-react'
import { request } from '../api/request'
import { DEFAULT_CADENCE, cadenceOptions, type CadenceId } from '../game/cadences'
import { btn } from '../ui/button'
import { Field } from '../ui/Field'
import { Segmented } from '../ui/Segmented'
import { Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { useAction } from '../ui/useAction'
import type { Detail } from './tournament'

const sizes = [
  { id: '4' as const, label: '4 joueurs', sub: '2 tours' },
  { id: '8' as const, label: '8 joueurs', sub: '3 tours' },
]

export function CreateForm() {
  const navigate = useNavigate()
  const { pending, error, setError, run } = useAction()
  const [name, setName] = useState('')
  const [cadence, setCadence] = useState<CadenceId>(DEFAULT_CADENCE)
  const [size, setSize] = useState<'4' | '8'>('4')

  function submit(e: FormEvent) {
    e.preventDefault()
    const clean = name.trim()
    if (clean.length < 3 || clean.length > 40) return setError('Le nom doit faire entre 3 et 40 caractères.')
    run(async () => navigate(`/tournois/${(await request<Detail>('/api/tournaments', { name: clean, cadence, size: +size })).id}`))
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-3 sm:max-w-md">
      <h2 className="flex items-center gap-2 font-semibold">
        <Plus className="size-4 text-mute" />
        Créer un tournoi
      </h2>
      <Field label="Nom" name="tournament-name" maxLength={40} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
      <Segmented label="Cadence" value={cadence} onChange={setCadence} options={cadenceOptions} />
      <Segmented label="Nombre de joueurs" value={size} onChange={setSize} options={sizes} />
      <Status error={error} />
      <button className={`${btn('primary')} justify-self-start`} disabled={pending}>
        {pending ? <Spinner /> : <Trophy />}
        Créer et m’inscrire
      </button>
    </form>
  )
}
