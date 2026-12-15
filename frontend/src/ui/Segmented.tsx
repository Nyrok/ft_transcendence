import type { LucideIcon } from 'lucide-react'

type Option<T> = { id: T; label: string; sub?: string; icon?: LucideIcon }

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: Option<T>[]; value: T; onChange: (id: T) => void }) {
  return (
    <fieldset className="grid auto-cols-fr grid-flow-col overflow-hidden rounded border border-line">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.id}
          className={`cursor-pointer border-l border-line py-2 text-center font-semibold first:border-l-0 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-accent ${
            value === option.id ? 'bg-raised text-paper' : 'text-mute hover:text-paper'
          }`}
        >
          <input type="radio" name={label} checked={value === option.id} onChange={() => onChange(option.id)} className="sr-only" />
          {option.label}
          {option.sub && (
            <span className="flex items-center justify-center gap-1 text-xs font-normal text-mute">
              {option.icon && <option.icon className="size-3" />}
              {option.sub}
            </span>
          )}
        </label>
      ))}
    </fieldset>
  )
}
