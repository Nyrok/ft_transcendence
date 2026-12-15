import type { LucideIcon } from 'lucide-react'

type Tab<T> = { id: T; label: string; icon: LucideIcon }

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: Tab<T>[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex shrink-0 gap-5 border-b border-line px-4">
      {tabs.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 pt-3.5 font-medium ${value === id ? 'border-accent text-paper' : 'border-transparent text-mute hover:text-paper'}`}
        >
          <Icon className="size-4" />
          {label}
        </button>
      ))}
    </div>
  )
}
