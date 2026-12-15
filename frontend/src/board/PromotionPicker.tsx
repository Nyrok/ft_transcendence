import type { Color, PieceSymbol } from 'chess.js'
import { PIECE_NAME, Piece } from './Piece'

const CHOICES = ['q', 'r', 'b', 'n'] as const

export function PromotionPicker({ color, onPick }: { color: Color; onPick: (piece: PieceSymbol) => void }) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-ink/80" role="dialog" aria-label="Choisir la promotion">
      <div className="flex gap-2 rounded-md border border-line bg-panel p-2">
        {CHOICES.map((piece) => (
          <button key={piece} aria-label={PIECE_NAME[piece]} onClick={() => onPick(piece)} className="grid size-16 place-items-center rounded bg-sq-light hover:bg-accent">
            <Piece type={piece} color={color} />
          </button>
        ))}
      </div>
    </div>
  )
}
