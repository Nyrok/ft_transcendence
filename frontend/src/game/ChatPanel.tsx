import type { FormEvent } from 'react'
import { Send } from 'lucide-react'
import { btn } from '../ui/button'
import type { ChatLine } from './session'

const MAX_LENGTH = 300

export function ChatPanel({ lines, onSend, readOnly = false }: { lines: ChatLine[]; onSend: (text: string) => void; readOnly?: boolean }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const input = e.currentTarget.elements.namedItem('msg') as HTMLInputElement
    const text = input.value.trim().slice(0, MAX_LENGTH)
    if (!text) return
    onSend(text)
    input.value = ''
  }

  return (
    <>
      <ul className="grid min-h-24 flex-1 content-start gap-3 overflow-y-auto px-4 py-3 max-lg:max-h-64" aria-live="polite">
        {lines.map((line, i) => (
          <li key={i}>
            <p className="text-xs text-mute">
              <b className={`font-semibold ${line.from === 'Vous' ? '' : 'text-paper'}`}>{line.from}</b> · {line.time}
            </p>
            <p>{line.text}</p>
          </li>
        ))}
        {lines.length === 0 && <li className="text-mute">Aucun message pour l’instant.</li>}
      </ul>
      {!readOnly && (
        <form onSubmit={submit} className="flex gap-2 border-t border-line p-4">
          <label htmlFor="msg" className="sr-only">
            Message
          </label>
          <input id="msg" name="msg" maxLength={MAX_LENGTH} autoComplete="off" placeholder="Écrire un message…" className="h-9 min-w-0 flex-1 rounded border border-line bg-ink px-3 placeholder:text-mute/60 focus:border-accent focus:outline-none" />
          <button className={btn('primary')} aria-label="Envoyer">
            <Send />
          </button>
        </form>
      )}
    </>
  )
}
