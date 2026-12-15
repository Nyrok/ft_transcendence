import { useEffect, useRef, useState } from 'react'

const INTERVAL_MS = 5000

// `send` starts a round trip; call `received` when the answer is back.
export function usePing(connected: boolean, send: (received: () => void) => void) {
  const [ping, setPing] = useState<number | null>(null)
  const sentAt = useRef(0)
  const received = () => setPing(Math.round(performance.now() - sentAt.current))

  useEffect(() => {
    if (!connected) return setPing(null)
    const measure = () => {
      sentAt.current = performance.now()
      send(received)
    }
    measure()
    const timer = setInterval(measure, INTERVAL_MS)
    return () => clearInterval(timer)
  }, [connected])

  return { ping, received }
}
