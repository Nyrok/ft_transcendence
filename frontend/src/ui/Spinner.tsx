import { LoaderCircle } from 'lucide-react'

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return <LoaderCircle aria-hidden className={`shrink-0 animate-spin motion-reduce:animate-none ${className}`} />
}

export function Loading() {
  return (
    <p role="status" className="flex items-center gap-2 py-6 text-mute">
      <Spinner />
      Chargement…
    </p>
  )
}
