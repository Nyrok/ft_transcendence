import type { ReactNode } from 'react'

export function Specimen({ name, file, children }: { name: string; file: string; children: ReactNode }) {
  return (
    <section aria-label={name} className="grid gap-3 border-b border-line py-5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
      <div>
        <h3 className="font-semibold">{name}</h3>
        <p className="mt-0.5 text-xs text-mute">{file}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  )
}
