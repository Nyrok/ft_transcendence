import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function FriendSection({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mt-7 flex items-center gap-1.5 border-b border-line pb-2 text-xs font-medium text-mute">
        <Icon className="size-3.5" />
        {title}
      </h2>
      <ul>{children}</ul>
    </section>
  )
}
