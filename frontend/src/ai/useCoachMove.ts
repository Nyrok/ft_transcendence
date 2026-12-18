import { useEffect, useRef } from 'react'
import type { Answer, Request } from './worker'

const MIN_THINKING_MS = 500

// Asks the coach for its move whenever `moves` is set, and never answers faster than a person would.
export function useCoachMove(moves: string[] | null, onMove: (san: string) => void) {
  const worker = useRef<Worker | null>(null)
  const lastRequest = useRef(0)

  useEffect(() => {
    worker.current = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    return () => worker.current?.terminate()
  }, [])

  useEffect(() => {
    if (!moves || !worker.current) return
    const id = ++lastRequest.current
    const asked = performance.now()
    let timer: ReturnType<typeof setTimeout>
    worker.current.onmessage = ({ data }: MessageEvent<Answer>) => {
      // An answer to an earlier request is for a position that is no longer on the board.
      if (data.id !== lastRequest.current || !data.san) return
      const san = data.san
      timer = setTimeout(() => onMove(san), Math.max(0, MIN_THINKING_MS - (performance.now() - asked)))
    }
    worker.current.postMessage({ id, moves } satisfies Request)
    return () => {
      lastRequest.current++
      clearTimeout(timer)
    }
  }, [moves?.length])
}
