import type { InputHTMLAttributes, ReactNode } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: ReactNode }

export function Field({ label, error, hint, id, ...input }: Props) {
  const fieldId = id ?? input.name
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={fieldId} className="font-medium">
        {label}
      </label>
      <input
        id={fieldId}
        aria-invalid={!!error}
        aria-describedby={`${fieldId}-hint`}
        className={`h-10 w-full min-w-0 rounded border bg-panel px-3 text-paper placeholder:text-mute/60 focus:border-accent focus:outline-none ${error ? 'border-danger' : 'border-line'}`}
        {...input}
      />
      <p id={`${fieldId}-hint`} className={`min-h-4 text-xs ${error ? 'text-danger' : 'text-mute'}`}>
        {error || hint}
      </p>
    </div>
  )
}
