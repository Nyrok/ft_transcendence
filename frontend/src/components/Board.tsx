import { useState } from 'react'
import type { Chess, Color, PieceSymbol, Square } from 'chess.js'

const NAME: Record<PieceSymbol, string> = { k: 'roi', q: 'dame', r: 'tour', b: 'fou', n: 'cavalier', p: 'pion' }
const FILES = 'abcdefgh'

export function Piece({ type, color }: { type: PieceSymbol; color: Color }) {
  return <img src={`/pieces/${type}${color === 'w' ? 'l' : 'd'}.svg`} alt="" draggable={false} className="pointer-events-none size-[88%]" />
}

type Props = {
  game: Chess
  orientation?: Color
  /** Color the user may move, or null for a read-only board. */
  playable?: Color | null
  lastMove?: { from: string; to: string } | null
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => void
}

export default function Board({ game, orientation = 'w', playable = null, lastMove, onMove }: Props) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null)

  const canMove = playable !== null && game.turn() === playable && !game.isGameOver()
  const targets = selected && canMove ? game.moves({ square: selected, verbose: true }) : []
  const checkSquare = game.inCheck()
    ? game.board().flat().find((p) => p?.type === 'k' && p.color === game.turn())?.square
    : undefined

  const ranks = orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const files = orientation === 'w' ? FILES : [...FILES].reverse().join('')

  function tryMove(to: Square) {
    const move = targets.find((m) => m.to === to)
    if (!selected || !move) return false
    if (move.promotion) setPromo({ from: selected, to })
    else onMove?.(selected, to)
    setSelected(null)
    return true
  }

  function click(sq: Square) {
    if (tryMove(sq)) return
    const p = game.get(sq)
    setSelected(canMove && p?.color === playable && sq !== selected ? sq : null)
  }

  return (
    <div className="relative aspect-square w-full select-none overflow-hidden rounded-xl">
      <div className="grid size-full grid-cols-8 grid-rows-8" role="grid" aria-label="Échiquier">
        {ranks.map((rank, r) =>
          [...files].map((file, f) => {
            const sq = `${file}${rank}` as Square
            const piece = game.get(sq)
            const light = (FILES.indexOf(file) + rank) % 2 === 0
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq)
            const target = targets.find((m) => m.to === sq)
            const bg =
              sq === selected || isLast
                ? light
                  ? 'bg-gold-soft'
                  : 'bg-gold-deep'
                : light
                  ? 'bg-lilac'
                  : 'bg-lilac-dim'
            return (
              <button
                key={sq}
                role="gridcell"
                aria-label={`${sq}${piece ? `, ${NAME[piece.type]} ${piece.color === 'w' ? 'blanc' : 'noir'}` : ''}`}
                aria-selected={sq === selected}
                onClick={() => click(sq)}
                onDragOver={(e) => target && e.preventDefault()}
                onDrop={() => tryMove(sq)}
                className={`relative grid place-items-center ${bg} ${
                  sq === checkSquare ? 'shadow-[inset_0_0_0_4px_#fb7185]' : ''
                }`}
              >
                {f === 0 && (
                  <span className={`absolute left-1 top-0.5 text-[10px] font-semibold ${light ? 'text-lilac-dim' : 'text-lilac'}`}>
                    {rank}
                  </span>
                )}
                {r === 7 && (
                  <span className={`absolute bottom-0.5 right-1 text-[10px] font-semibold ${light ? 'text-lilac-dim' : 'text-lilac'}`}>
                    {file}
                  </span>
                )}
                {piece && (
                  <span
                    draggable={canMove && piece.color === playable}
                    onDragStart={() => setSelected(sq)}
                    className={`grid size-full place-items-center ${canMove && piece.color === playable ? 'cursor-grab' : ''}`}
                  >
                    <Piece type={piece.type} color={piece.color} />
                  </span>
                )}
                {target &&
                  (piece ? (
                    <span className="absolute inset-1 rounded-full border-4 border-gold/80" />
                  ) : (
                    <span className="absolute size-[28%] rounded-full bg-gold/90" />
                  ))}
              </button>
            )
          }),
        )}
      </div>

      {promo && (
        <div className="absolute inset-0 grid place-items-center bg-plum/80" role="dialog" aria-label="Choisir la promotion">
          <div className="flex gap-2 rounded-2xl bg-plum-card p-3">
            {(['q', 'r', 'b', 'n'] as const).map((p) => (
              <button
                key={p}
                aria-label={NAME[p]}
                onClick={() => {
                  onMove?.(promo.from, promo.to, p)
                  setPromo(null)
                }}
                className="grid size-16 place-items-center rounded-xl bg-lilac hover:bg-gold-soft"
              >
                <Piece type={p} color={game.turn()} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
