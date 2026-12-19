import type { ReactNode } from 'react'

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="border-b border-line pb-5">
      <h1 className="text-3xl font-extrabold leading-none tracking-tight">{title}</h1>
      {children && <div className="mt-2 text-mute">{children}</div>}
    </header>
  )
}
