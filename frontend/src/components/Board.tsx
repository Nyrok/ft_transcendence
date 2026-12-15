import { useEffect, useRef, useState, type DragEvent } from 'react'
import type { Chess, Color, PieceSymbol, Square } from 'chess.js'
import { Hash, Timer } from 'lucide-react'
import { MoveBadge } from './ui'
import type { Rating } from '../lib/review'

const NAME: Record<PieceSymbol, string> = { k: 'roi', q: 'dame', r: 'tour', b: 'fou', n: 'cavalier', p: 'pion' }
const FILES = 'abcdefgh'

export function Piece({ type, color, className = '' }: { type: PieceSymbol; color: Color; className?: string }) {
  return <img src={`/pieces/${type}${color === 'w' ? 'l' : 'd'}.svg`} alt="" draggable={false} className={`pointer-events-none size-[88%] ${className}`} />
}

type Placed = { id: number; type: PieceSymbol; color: Color; square: Square }
type FromTo = { from: Square; to: Square }

type Props = {
  game: Chess
  orientation?: Color
  /** Color the user may move, or null for a read-only board. */
  playable?: Color | null
  lastMove?: { from: string; to: string } | null
  /** Classification badge pinned on the last move's square. */
  mark?: Rating | null
  /** Side that lost on time: its king gets a clock badge. */
  flagged?: Color | null
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => void
}

export default function Board({ game, orientation = 'w', playable = null, lastMove, mark, flagged, onMove }: Props) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [promo, setPromo] = useState<FromTo | null>(null)
  const [premove, setPremove] = useState<FromTo | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const live = playable !== null && !game.isGameOver()
  const canMove = live && game.turn() === playable
  const targets = selected && canMove ? game.moves({ square: selected, verbose: true }) : []
  const mated = game.isCheckmate() ? game.turn() : null
  const flaggedKing = flagged ? game.board().flat().find((p) => p?.type === 'k' && p.color === flagged)?.square : undefined
  const checkSquare = game.inCheck()
    ? game.board().flat().find((p) => p?.type === 'k' && p.color === game.turn())?.square
    : undefined

  const ranks = orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const files = orientation === 'w' ? FILES : [...FILES].reverse().join('')
  /** Top-left corner of a square, in percent of the board. */
  const at = (sq: string) => ({ left: `${files.indexOf(sq[0]) * 12.5}%`, top: `${ranks.indexOf(+sq[1]) * 12.5}%` })

  // Each piece keeps the same id from one position to the next, so React keeps its
  // element and the CSS transition slides it to the new square.
  const ids = useRef({ next: 0, map: new Map<Square, Placed>() })
  const pieces = (() => {
    const prev = ids.current.map
    const next = new Map<Square, Placed>()
    const moved = []
    for (const p of game.board().flat()) {
      if (!p) continue
      const old = prev.get(p.square)
      if (old && old.type === p.type && old.color === p.color) next.set(p.square, old)
      else moved.push(p)
    }
    const gone = [...prev.values()].filter((o) => next.get(o.square) !== o)
    const take = (match: (o: Placed) => boolean) => {
      const i = gone.findIndex(match)
      return i < 0 ? undefined : gone.splice(i, 1)[0]
    }
    for (const p of moved) {
      // The piece that left the last move's origin (a promoted pawn changes type), else any lost twin (castling rook, history jumps).
      const old = (lastMove?.to === p.square && take((o) => o.square === lastMove.from && o.color === p.color)) || take((o) => o.type === p.type && o.color === p.color)
      next.set(p.square, { id: old ? old.id : ids.current.next++, type: p.type, color: p.color, square: p.square })
    }
    ids.current.map = next
    return [...next.values()].sort((a, b) => a.id - b.id)
  })()

  // A premove is played as soon as the turn comes back, if it is legal by then.
  useEffect(() => {
    if (!premove || !canMove) return
    const move = game.moves({ square: premove.from, verbose: true }).find((m) => m.to === premove.to)
    setPremove(null)
    if (move) onMove?.(premove.from, premove.to, move.promotion ? 'q' : undefined)
  }, [canMove, premove])
  useEffect(() => {
    if (!live) setPremove(null)
  }, [live])

  const own = (sq: Square) => live && game.get(sq)?.color === playable

  /** Plays, or queues as a premove when it is the opponent's turn. */
  function tryMove(to: Square) {
    if (!selected || to === selected) return false
    if (!canMove) {
      if (!live) return false
      setPremove({ from: selected, to })
      setSelected(null)
      return true
    }
    const move = targets.find((m) => m.to === to)
    if (!move) return false
    if (move.promotion) setPromo({ from: selected, to })
    else onMove?.(selected, to)
    setSelected(null)
    return true
  }

  function click(sq: Square) {
    if (tryMove(sq)) return
    setPremove(null)
    setSelected(own(sq) && sq !== selected ? sq : null)
  }

  function dragStart(e: DragEvent, sq: Square) {
    setPremove(null)
    setSelected(sq)
    // The piece is drawn in its own layer, so it has to be named as the drag image.
    const img = root.current?.querySelector(`[data-piece="${sq}"]`)
    if (img) e.dataTransfer.setDragImage(img, img.clientWidth / 2, img.clientHeight / 2)
  }

  return (
    <div ref={root} className="relative aspect-square w-full select-none" onContextMenu={(e) => premove && (e.preventDefault(), setPremove(null))}>
      <div className="grid size-full grid-cols-8 grid-rows-8" role="grid" aria-label="Échiquier">
        {ranks.map((rank, r) =>
          [...files].map((file, f) => {
            const sq = `${file}${rank}` as Square
            const piece = game.get(sq)
            const light = (FILES.indexOf(file) + rank) % 2 === 0
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq)
            const isPremove = premove && (premove.from === sq || premove.to === sq)
            const target = targets.find((m) => m.to === sq)
            const tint = sq === checkSquare && mated ? '#e5484dcc' : isPremove ? '#d2555599' : sq === selected || isLast ? '#e2b23c99' : null
            return (
              <button
                key={sq}
                role="gridcell"
                aria-label={`${sq}${piece ? `, ${NAME[piece.type]} ${piece.color === 'w' ? 'blanc' : 'noir'}` : ''}${sq === checkSquare && mated ? ', échec et mat' : ''}`}
                aria-selected={sq === selected}
                draggable={own(sq)}
                onDragStart={(e) => dragStart(e, sq)}
                onClick={() => click(sq)}
                onDragOver={(e) => (target || (live && !canMove)) && e.preventDefault()}
                onDrop={() => tryMove(sq)}
                style={tint ? { backgroundImage: `linear-gradient(${tint},${tint})` } : undefined}
                className={`relative grid place-items-center ${light ? 'bg-sq-light' : 'bg-sq-dark'} ${own(sq) ? 'cursor-grab' : ''} ${
                  sq === checkSquare && !mated ? 'shadow-[inset_0_0_0_4px_#e5484d]' : ''
                }`}
              >
                {f === 0 && <span className={`absolute left-1 top-0.5 text-[10px] font-semibold ${light ? 'text-sq-dark' : 'text-sq-light'}`}>{rank}</span>}
                {r === 7 && <span className={`absolute bottom-0.5 right-1 text-[10px] font-semibold ${light ? 'text-sq-dark' : 'text-sq-light'}`}>{file}</span>}
                {target && (piece ? <span className="absolute inset-1 rounded-full border-4 border-ink/25" /> : <span className="absolute size-[28%] rounded-full bg-ink/25" />)}
              </button>
            )
          }),
        )}
      </div>

      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {pieces.map((p) => (
          <div key={p.id} data-piece={p.square} style={at(p.square)} className="absolute grid size-[12.5%] place-items-center transition-[left,top] duration-200 ease-out motion-reduce:transition-none">
            {/* Checkmate: the king is knocked over. */}
            <Piece type={p.type} color={p.color} className={`transition-transform delay-200 duration-500 motion-reduce:transition-none ${p.type === 'k' && p.color === mated ? 'rotate-90' : ''}`} />
          </div>
        ))}
        {mated && checkSquare && (
          <div style={at(checkSquare)} className="absolute size-[12.5%]">
            <span title="Échec et mat" className="absolute -right-[12%] -top-[12%] grid size-[38%] place-items-center rounded-full bg-[#e5484d] text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)] drop-shadow-[0_1px_2px_rgb(0_0_0/0.5)]">
              <Hash className="size-[70%]" strokeWidth={3.5} />
            </span>
          </div>
        )}
        {flaggedKing && (
          <div style={at(flaggedKing)} className="absolute size-[12.5%]">
            <span title="Temps écoulé" className="absolute -right-[12%] -top-[12%] grid size-[38%] place-items-center rounded-full bg-[#e5484d] text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)] drop-shadow-[0_1px_2px_rgb(0_0_0/0.5)]">
              <Timer className="size-[70%]" strokeWidth={3} />
            </span>
          </div>
        )}
        {mark && lastMove && (
          <div style={at(lastMove.to)} className="absolute size-[12.5%]">
            <MoveBadge rating={mark} className="absolute -right-[12%] -top-[12%] size-[38%] drop-shadow-[0_1px_2px_rgb(0_0_0/0.5)]" />
          </div>
        )}
      </div>

      {promo && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-ink/80" role="dialog" aria-label="Choisir la promotion">
          <div className="flex gap-2 rounded-md border border-line bg-panel p-2">
            {(['q', 'r', 'b', 'n'] as const).map((p) => (
              <button
                key={p}
                aria-label={NAME[p]}
                onClick={() => {
                  onMove?.(promo.from, promo.to, p)
                  setPromo(null)
                }}
                className="grid size-16 place-items-center rounded bg-sq-light hover:bg-accent"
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
