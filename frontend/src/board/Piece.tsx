import type { Color, PieceSymbol } from 'chess.js'

export const PIECE_NAME: Record<PieceSymbol, string> = { k: 'roi', q: 'dame', r: 'tour', b: 'fou', n: 'cavalier', p: 'pion' }

export function Piece({ type, color, className = '' }: { type: PieceSymbol; color: Color; className?: string }) {
  return <img src={`/pieces/${type}${color === 'w' ? 'l' : 'd'}.svg`} alt="" draggable={false} className={`pointer-events-none size-[88%] ${className}`} />
}
