import { useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { btn } from '../../ui/button'
import { Spinner } from '../../ui/Spinner'
import { MAX_LENGTH } from '../services/chatService'

export function MessageForm({ onSend, onTyping }: { onSend: (text: string) => Promise<unknown>; onTyping?: () => void }) {
  const [text, setText] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const clean = text.trim()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!clean || pending) return
    setPending(true)
    setError('')
    try {
      await onSend(clean)
      setText('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="border-t border-line p-3">
      <div className="flex gap-2">
        <label htmlFor="message" className="sr-only">
          Message
        </label>
        <input
          id="message"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (e.target.value.trim()) onTyping?.()
          }}
          maxLength={MAX_LENGTH}
          autoComplete="off"
          autoFocus
          placeholder="Écrire un message…"
          className="h-10 min-w-0 flex-1 rounded border border-line bg-ink px-3 placeholder:text-mute/60 focus:border-accent focus:outline-none"
        />
        <button className={`${btn('primary')} h-10`} disabled={!clean || pending} aria-label="Envoyer">
          {pending ? <Spinner /> : <Send />}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  )
}
