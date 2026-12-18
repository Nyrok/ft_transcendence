import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Swords } from 'lucide-react'
import { DEFAULT_CADENCE, cadenceOptions, type CadenceId } from '../../game/cadences'
import { btn } from '../../ui/button'
import { Dialog } from '../../ui/Dialog'
import { Segmented } from '../../ui/Segmented'
import { Spinner } from '../../ui/Spinner'
import { Status } from '../../ui/Status'
import { useAction } from '../../ui/useAction'
import { chatPagePath, invite } from '../services/chatService'

type Props = { pseudo: string; label?: string; variant?: 'secondary' | 'ghost'; onSent?: () => void }

// Sends an invitation to play through the chat, where both players then start the game.
export function ChallengeButton({ pseudo, label, variant = 'secondary', onSent }: Props) {
  const navigate = useNavigate()
  const { pending, error, run } = useAction()
  const [open, setOpen] = useState(false)
  const [cadence, setCadence] = useState<CadenceId>(DEFAULT_CADENCE)

  async function send() {
    if (!(await run(() => invite(pseudo, cadence)))) return
    setOpen(false)
    onSent?.()
    navigate(chatPagePath(pseudo))
  }

  return (
    <>
      <button className={btn(variant)} onClick={() => setOpen(true)} aria-label={`Défier ${pseudo}`} title="Défier">
        <Swords />
        {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Défier ${pseudo}`}>
        <Segmented label="Cadence" value={cadence} onChange={setCadence} options={cadenceOptions} />
        <Status error={error} />
        <button className={btn('primary')} disabled={pending} onClick={send}>
          {pending ? <Spinner /> : <Swords />}
          Envoyer le défi
        </button>
      </Dialog>
    </>
  )
}
