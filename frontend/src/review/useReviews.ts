import { useEffect, useState } from 'react'
import type { Chess } from 'chess.js'
import { classify, type Review } from './classify'

// One move per tick, so the board never freezes.
export function useReviews(game: Chess, moveCount: number, enabled: boolean) {
  const [reviews, setReviews] = useState<Review[]>([])

  useEffect(() => {
    const next = reviews.length
    if (!enabled || next >= moveCount) return
    const timer = setTimeout(() => {
      const review = classify(game.history(), next)
      setReviews((done) => (done.length === next ? [...done, review] : done))
    }, 0)
    return () => clearTimeout(timer)
  }, [enabled, reviews.length, moveCount])

  return reviews
}
