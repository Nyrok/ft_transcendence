import { btn } from '../ui/button'
import type { Session } from './session'

export function DrawOffer({ session }: { session: Session }) {
  if (session.drawOffer !== 'in' || session.end) return null
  return (
    <div className="flex gap-2 pb-2">
      <button className={`${btn('primary')} flex-1`} onClick={session.acceptDraw}>
        Accepter la nulle
      </button>
      <button className={`${btn('secondary')} flex-1`} onClick={session.declineDraw}>
        Continuer à jouer
      </button>
    </div>
  )
}
