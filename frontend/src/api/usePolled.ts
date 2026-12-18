import { useCallback, useEffect, useState } from 'react'
import { request } from './request'

const POLL_MS = 4000

// undefined while loading, null when the first load failed. `reload` fetches at once.
export function usePolled<T>(path: string) {
  const [data, setData] = useState<T | null | undefined>(undefined)
  const reload = useCallback(() => request<T>(path).then(setData, () => setData((old) => old ?? null)), [path])

  useEffect(() => {
    reload()
    const timer = setInterval(() => document.visibilityState === 'visible' && reload(), POLL_MS)
    return () => clearInterval(timer)
  }, [reload])

  return [data, setData, reload] as const
}
