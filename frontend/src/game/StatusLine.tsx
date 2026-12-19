import { Spinner } from '../ui/Spinner'
import { cadenceLabel } from './cadences'
import { Connection } from './Connection'
import { sideName, type Session } from './session'

const KIND = { watch: ' · spectateur', ia: '', online: ' · classée' }

// Once the game is over the result is in the summary tab; while searching it is in the opponent's seat.
function statusText({ game, me, mode, opponent, opponentOnline, drawOffer }: Session) {
  if (mode === 'watch') return `Trait aux ${sideName(game.turn())}`
  if (!opponentOnline) return `${opponent.name} s’est déconnecté, sa pendule tourne`
  if (drawOffer === 'in') return `${opponent.name} propose la nulle`
  if (game.turn() !== me) return `${opponent.name} réfléchit…`
  return game.inCheck() ? 'Vous êtes en échec, à vous de jouer' : 'À vous de jouer'
}

export function StatusLine({ session }: { session: Session }) {
  const idle = !!session.end || session.searching
  const waitingForMove = !idle && session.mode !== 'watch' && session.game.turn() !== session.me
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 pb-1 text-xs text-mute">
      <span aria-live="polite" className="flex items-center gap-1.5">
        {waitingForMove && <Spinner className="size-3" />}
        {idle ? '' : statusText(session)}
      </span>
      <span className="flex items-center gap-3">
        <Connection ping={session.ping} offline={!session.connected} className="lg:hidden" />
        <span>
          {cadenceLabel(session.cadence.id)}
          {session.match ? ' · match de tournoi' : KIND[session.mode]}
        </span>
      </span>
    </div>
  )
}
