import type { Review } from './classify.ts'

const MIN_MOVES = 5

// ponytail: a joke number from the average loss per move, not a performance rating.
export function estimateElo(reviews: Pick<Review, 'rating' | 'loss'>[]) {
  const judged = reviews.filter((review) => review.rating !== 'book' && review.rating !== 'forced')
  if (judged.length < MIN_MOVES) return null
  const average = judged.reduce((sum, review) => sum + Math.min(review.loss, 5), 0) / judged.length
  return Math.round(Math.max(300, 2300 - average * 1100) / 10) * 10
}
