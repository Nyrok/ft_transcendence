import type { ReactNode } from 'react'

export function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-6 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {text && <p className="mt-1 text-xs text-mute">{text}</p>}
      </div>
      <div className="grid content-start gap-3">{children}</div>
    </section>
  )
}
