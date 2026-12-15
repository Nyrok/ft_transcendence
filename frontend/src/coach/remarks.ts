import type { Color, Move } from 'chess.js'
import type { Review } from '../review/classify'
import { comment } from './comment'

export type Remark = { ply: number; text: string }

// What the coach has said up to `ply`: stepping back through the moves steps back through its remarks.
export function remarksUpTo(history: Move[], reviews: Review[], player: Color, ply: number): Remark[] {
  return reviews.slice(0, ply).flatMap((review, i) => {
    const text = comment(history[i], review, history[i].color === player, i)
    return text ? [{ ply: i + 1, text }] : []
  })
}
