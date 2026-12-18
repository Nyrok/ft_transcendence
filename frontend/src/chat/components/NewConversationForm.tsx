import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PenLine } from 'lucide-react'
import { rules } from '../../auth/rules'
import { btn } from '../../ui/button'
import { chatPagePath } from '../services/chatService'

// Starts a conversation with any player by their pseudo.
export function NewConversationForm() {
  const navigate = useNavigate()
  const [pseudo, setPseudo] = useState('')
  const [error, setError] = useState('')
  const name = pseudo.trim()

  function submit(e: FormEvent) {
    e.preventDefault()
    const invalid = rules.pseudo(name)
    if (invalid) return setError(invalid)
    setError('')
    setPseudo('')
    navigate(chatPagePath(name))
  }

  return (
    <form onSubmit={submit} noValidate className="mb-3">
      <div className="flex gap-2">
        <label htmlFor="to" className="sr-only">
          Écrire à
        </label>
        <input
          id="to"
          value={pseudo}
          onChange={(e) => setPseudo(e.target.value)}
          placeholder="Écrire à… (pseudo)"
          autoComplete="off"
          aria-invalid={!!error}
          aria-describedby="to-error"
          className="h-9 min-w-0 flex-1 rounded border border-line bg-panel px-3 placeholder:text-mute/60 focus:border-accent focus:outline-none"
        />
        <button className={btn('secondary')} disabled={!name} aria-label="Nouvelle conversation" title="Nouvelle conversation">
          <PenLine />
        </button>
      </div>
      {error && (
        <p id="to-error" className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  )
}
