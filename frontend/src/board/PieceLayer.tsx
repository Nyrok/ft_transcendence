import type { Color, Square } from 'chess.js'
import { Hash, Timer } from 'lucide-react'
import { MoveBadge } from '../review/MoveBadge'
import type { Rating } from '../review/ratings'
import { Piece } from './Piece'
import { SquareBadge, badgePlace } from './SquareBadge'
import type { Placed } from './usePieceIds'

type Props = {
  pieces: Placed[]
  cornerOf: (square: string) => { left: string; top: string }
  mated: Color | null
  matedKing?: Square
  flaggedKing?: Square
  mark?: { square: string; rating: Rating } | null
}

const square = 'absolute size-[12.5%]'

export function PieceLayer({ pieces, cornerOf, mated, matedKing, flaggedKing, mark }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {pieces.map((piece) => (
        <div key={piece.id} data-piece={piece.square} style={cornerOf(piece.square)} className={`${square} grid place-items-center transition-[left,top] duration-200 ease-out motion-reduce:transition-none`}>
          <Piece type={piece.type} color={piece.color} className={`transition-transform delay-200 duration-500 motion-reduce:transition-none ${piece.type === 'k' && piece.color === mated ? 'rotate-90' : ''}`} />
        </div>
      ))}
      {matedKing && (
        <div style={cornerOf(matedKing)} className={square}>
          <SquareBadge icon={Hash} title="Échec et mat" />
        </div>
      )}
      {flaggedKing && (
        <div style={cornerOf(flaggedKing)} className={square}>
          <SquareBadge icon={Timer} title="Temps écoulé" />
        </div>
      )}
      {mark && (
        <div style={cornerOf(mark.square)} className={square}>
          <MoveBadge rating={mark.rating} className={badgePlace} />
        </div>
      )}
    </div>
  )
}
