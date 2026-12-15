import type { Color, Move } from 'chess.js'
import type { Review } from '../review/classify'
import { MoveBadge } from '../review/MoveBadge'
import { BAD_RATINGS, ratingLabel } from '../review/ratings'
import { moveNumber } from './san'

const SHOWN = 3

type Props = { history: Move[]; reviews: Review[]; player: Color; remark?: (ply: number) => string | undefined; onGoTo: (ply: number) => void }

export function WorstMoves({ history, reviews, player, remark, onGoTo }: Props) {
  const worst = reviews
    .map((review, index) => ({ review, index }))
    .filter(({ review, index }) => history[index].color === player && BAD_RATINGS.includes(review.rating))
    .sort((a, b) => b.review.loss - a.review.loss)
    .slice(0, SHOWN)
  if (!worst.length) return null

  return (
    <ol className="border-t border-line">
      {worst.map(({ review, index }) => (
        <li key={index} className="border-b border-line">
          <button onClick={() => onGoTo(index + 1)} className="grid w-full grid-cols-[1.5rem_1fr] items-center px-4 py-2 text-left hover:bg-raised">
            <MoveBadge rating={review.rating} />
            <b className="font-semibold">{moveNumber(index, history[index].san)}</b>
            <span className={`col-start-2 ${remark ? 'text-[0.95rem] font-medium leading-snug' : 'text-xs text-mute'}`}>{remark?.(index + 1) ?? ratingLabel[review.rating]}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
