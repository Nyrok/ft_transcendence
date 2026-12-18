import { Flag, Handshake, X } from 'lucide-react'
import { btn } from '../ui/button'
import type { Session } from './session'

type Props = { session: Session; onResign: () => void; onOfferDraw: () => void }

export function GameActions({ session, onResign, onOfferDraw }: Props) {
  if (session.end || session.mode === 'watch') return null
  if (session.searching)
    return (
      <div className="border-t border-line p-4">
        <button className={`${btn('secondary')} w-full`} onClick={session.cancelSearch}>
          <X />
          {session.match ? 'Retour au tournoi' : session.challenge ? 'Retour' : 'Annuler la recherche'}
        </button>
      </div>
    )
  return (
    <div className="flex gap-2 border-t border-line p-4">
      {session.mode === 'online' && (
        <button className={`${btn('secondary')} flex-1`} disabled={session.drawOffer === 'out'} onClick={onOfferDraw}>
          <Handshake />
          {session.drawOffer === 'out' ? 'Nulle proposée' : 'Nulle'}
        </button>
      )}
      <button className={`${btn('secondary')} flex-1`} onClick={onResign}>
        <Flag />
        Abandonner
      </button>
    </div>
  )
}
