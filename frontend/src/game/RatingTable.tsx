import type { Color, Move } from 'chess.js'
import type { Review } from '../review/classify'
import { MoveBadge } from '../review/MoveBadge'
import { RATINGS, ratingLabel, type Rating } from '../review/ratings'
import { otherColor } from './session'

type Props = { history: Move[]; reviews: Review[]; player: Color; names: { player: string; opponent: string } }

export function RatingTable({ history, reviews, player, names }: Props) {
  const count = (color: Color, rating: Rating) => reviews.filter((review, i) => review.rating === rating && history[i].color === color).length || '–'
  return (
    <table className="w-full">
      <thead>
        <tr className="text-xs text-mute">
          <th className="w-16 px-2 py-2 font-medium">{names.player}</th>
          <th />
          <th className="w-16 px-2 py-2 font-medium">{names.opponent}</th>
        </tr>
      </thead>
      <tbody>
        {RATINGS.map((rating) => (
          <tr key={rating} className="border-t border-line">
            <td className="py-1.5 text-center font-semibold">{count(player, rating)}</td>
            <td className="flex items-center gap-2 py-1.5">
              <MoveBadge rating={rating} />
              {ratingLabel[rating]}
            </td>
            <td className="py-1.5 text-center font-semibold">{count(otherColor(player), rating)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
