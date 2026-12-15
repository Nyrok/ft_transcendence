import { useEffect, useState } from 'react'
import { request } from './request'

const POLL_MS = 4000

// undefined while loading, null when the first load failed.
export function usePolled<T>(path: string) {
  const [data, setData] = useState<T | null | undefined>(undefined)

  useEffect(() => {
    const load = () => request<T>(path).then(setData, () => setData((old) => old ?? null))
    load()
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    return () => clearInterval(timer)
  }, [path])

  return [data, setData] as const
}
