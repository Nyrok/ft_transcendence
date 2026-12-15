import { useEffect, useRef, type ReactNode } from 'react'
import type { Move } from 'chess.js'
import type { Review } from '../review/classify'
import { MoveBadge } from '../review/MoveBadge'
import { frenchSan } from './san'

type Props = { history: Move[]; reviews: Review[]; ply: number; live: boolean; onGoTo: (ply: number) => void; empty: ReactNode }

export function MoveList({ history, reviews, ply, live, onGoTo, empty }: Props) {
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (live) list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [history.length, live])

  const turns = Array.from({ length: Math.ceil(history.length / 2) }, (_, turn) => [2 * turn, 2 * turn + 1])
  return (
    <ol ref={list} aria-label="Coups" className="min-h-24 flex-1 overflow-y-auto px-4 py-3 max-lg:max-h-56">
      {turns.map((plies, turn) => (
        <li key={turn} className="grid grid-cols-[1.75rem_1fr_1fr] items-center py-0.5">
          <span className="text-mute">{turn + 1}</span>
          {plies.map((index) =>
            history[index] ? (
              <button
                key={index}
                onClick={() => onGoTo(index + 1)}
                aria-current={ply === index + 1}
                className={`-ml-1 flex items-center gap-1.5 justify-self-start rounded px-1.5 py-0.5 font-medium hover:bg-raised ${ply === index + 1 ? 'bg-raised' : ''}`}
              >
                {reviews[index] && <MoveBadge rating={reviews[index].rating} />}
                {frenchSan(history[index].san)}
              </button>
            ) : (
              <span key={index} />
            ),
          )}
        </li>
      ))}
      {history.length === 0 && <li className="flex items-center gap-2 text-mute">{empty}</li>}
    </ol>
  )
}
