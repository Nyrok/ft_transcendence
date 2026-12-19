import { useRef, useState, type DragEvent } from 'react'
import type { Chess, Color, PieceSymbol, Square } from 'chess.js'
import type { Rating } from '../review/ratings'
import { kingSquare, layout, type FromTo } from './geometry'
import { PieceLayer } from './PieceLayer'
import { PromotionPicker } from './PromotionPicker'
import { Squares } from './Squares'
import { usePieceIds } from './usePieceIds'
import { usePremove } from './usePremove'

type Props = {
  game: Chess
  orientation?: Color
  playable?: Color | null // colour the user may move, null for a read-only board
  lastMove?: { from: string; to: string } | null
  mark?: Rating | null
  flagged?: Color | null
  burnt?: string[] // squares whose piece has been destroyed
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => void
}

export function Board({ game, orientation = 'w', playable = null, lastMove, mark, flagged, burnt, onMove }: Props) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [promotion, setPromotion] = useState<FromTo | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const live = playable !== null && !game.isGameOver()
  const canMove = live && game.turn() === playable
  const [premove, setPremove] = usePremove(game, live, canMove, onMove)
  const pieces = usePieceIds(game, lastMove)
  const { ranks, files, cornerOf } = layout(orientation)

  const targets = selected && canMove ? game.moves({ square: selected, verbose: true }) : []
  const mated = game.isCheckmate() ? game.turn() : null
  const checkSquare = game.inCheck() ? kingSquare(game, game.turn()) : undefined
  const isOwn = (square: Square) => live && game.get(square)?.color === playable

  function highlighted(square: Square) {
    if (mated && square === checkSquare) return 'mate'
    if (premove && (premove.from === square || premove.to === square)) return 'premove'
    if (square === selected || lastMove?.from === square || lastMove?.to === square) return 'highlight'
    return null
  }

  // Plays the move, or keeps it as a premove while the opponent is to move.
  function tryMove(to: Square) {
    if (!selected || to === selected || !live) return false
    if (!canMove) setPremove({ from: selected, to })
    else {
      const move = targets.find((m) => m.to === to)
      if (!move) return false
      if (move.promotion) setPromotion({ from: selected, to })
      else onMove?.(selected, to)
    }
    setSelected(null)
    return true
  }

  function click(square: Square) {
    if (tryMove(square)) return
    setPremove(null)
    setSelected(isOwn(square) && square !== selected ? square : null)
  }

  function dragStart(e: DragEvent, square: Square) {
    setPremove(null)
    setSelected(square)
    // Pieces are drawn in their own layer, so the drag image has to be named.
    const image = root.current?.querySelector(`[data-piece="${square}"]`)
    if (image) e.dataTransfer.setDragImage(image, image.clientWidth / 2, image.clientHeight / 2)
  }

  function cancelPremove(e: { preventDefault: () => void }) {
    if (!premove) return
    e.preventDefault()
    setPremove(null)
  }

  return (
    <div ref={root} className="relative aspect-square w-full select-none" onContextMenu={cancelPremove}>
      <Squares
        game={game}
        ranks={ranks}
        files={files}
        targets={targets}
        highlighted={highlighted}
        checkSquare={checkSquare}
        selected={selected}
        draggable={isOwn}
        droppable={(square) => (live && !canMove) || targets.some((move) => move.to === square)}
        onClick={click}
        onDragStart={dragStart}
        onDrop={tryMove}
      />
      <PieceLayer
        pieces={pieces}
        cornerOf={cornerOf}
        mated={mated}
        burnt={burnt}
        matedKing={mated ? checkSquare : undefined}
        flaggedKing={flagged ? kingSquare(game, flagged) : undefined}
        mark={mark && lastMove ? { square: lastMove.to, rating: mark } : null}
      />
      {promotion && (
        <PromotionPicker
          color={game.turn()}
          onPick={(piece) => {
            onMove?.(promotion.from, promotion.to, piece)
            setPromotion(null)
          }}
        />
      )}
    </div>
  )
}
