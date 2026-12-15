import { ratingLabel, type Rating } from './ratings'

export function MoveBadge({ rating, className = 'size-4' }: { rating: Rating; className?: string }) {
  return <img src={`/classifications/${rating}.png`} alt={ratingLabel[rating]} title={ratingLabel[rating]} draggable={false} className={`shrink-0 ${className}`} />
}
