import type { DragEvent } from 'react'
import type { Chess, Move, Square } from 'chess.js'
import { isLight } from './geometry'
import { PIECE_NAME } from './Piece'

const TINT = { mate: '#e5484dcc', premove: '#d2555599', highlight: '#e2b23c99' }

type Props = {
  game: Chess
  ranks: number[]
  files: string[]
  targets: Move[]
  highlighted: (square: Square) => keyof typeof TINT | null
  checkSquare?: Square
  selected: Square | null
  draggable: (square: Square) => boolean
  droppable: (square: Square) => boolean
  onClick: (square: Square) => void
  onDragStart: (e: DragEvent, square: Square) => void
  onDrop: (square: Square) => void
}

export function Squares({ game, ranks, files, targets, highlighted, checkSquare, selected, draggable, droppable, onClick, onDragStart, onDrop }: Props) {
  return (
    <div className="grid size-full grid-cols-8 grid-rows-8" role="grid" aria-label="Échiquier">
      {ranks.map((rank, row) =>
        files.map((file, column) => {
          const square = `${file}${rank}` as Square
          const piece = game.get(square)
          const light = isLight(file, rank)
          const tint = highlighted(square)
          const target = targets.some((move) => move.to === square)
          const coordinate = `absolute text-[10px] font-semibold ${light ? 'text-sq-dark' : 'text-sq-light'}`
          const label = [square, piece && `${PIECE_NAME[piece.type]} ${piece.color === 'w' ? 'blanc' : 'noir'}`, tint === 'mate' && 'échec et mat'].filter(Boolean).join(', ')
          return (
            <button
              key={square}
              role="gridcell"
              aria-label={label}
              aria-selected={square === selected}
              draggable={draggable(square)}
              onDragStart={(e) => onDragStart(e, square)}
              onClick={() => onClick(square)}
              onDragOver={(e) => droppable(square) && e.preventDefault()}
              onDrop={() => onDrop(square)}
              style={tint ? { backgroundImage: `linear-gradient(${TINT[tint]},${TINT[tint]})` } : undefined}
              className={`relative grid place-items-center ${light ? 'bg-sq-light' : 'bg-sq-dark'} ${draggable(square) ? 'cursor-grab' : ''} ${
                square === checkSquare && tint !== 'mate' ? 'shadow-[inset_0_0_0_4px_#e5484d]' : ''
              }`}
            >
              {column === 0 && <span className={`${coordinate} left-1 top-0.5`}>{rank}</span>}
              {row === 7 && <span className={`${coordinate} bottom-0.5 right-1`}>{file}</span>}
              {target && (piece ? <span className="absolute inset-1 rounded-full border-4 border-ink/25" /> : <span className="absolute size-[28%] rounded-full bg-ink/25" />)}
            </button>
          )
        }),
      )}
    </div>
  )
}
