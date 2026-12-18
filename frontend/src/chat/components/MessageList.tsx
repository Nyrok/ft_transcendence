import { useEffect, useRef } from 'react'
import { fullTime, messageTime, type Message } from '../services/chatService'

export function MessageList({ messages }: { messages: Message[] }) {
  const end = useRef<HTMLLIElement>(null)
  const lastId = messages.at(-1)?.id
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lastId])

  return (
    <ul className="grid flex-1 content-start gap-2 overflow-y-auto p-4" aria-live="polite">
      {messages.length === 0 && <li className="text-mute">Aucun message. Dites bonjour !</li>}
      {messages.map((m) => (
        <li key={m.id} className={`flex max-w-[80%] flex-col ${m.mine ? 'items-end justify-self-end' : 'items-start justify-self-start'}`}>
          <p className={`whitespace-pre-wrap break-words rounded-lg px-3 py-2 ${m.mine ? 'bg-accent text-ink' : 'bg-raised'}`}>{m.text}</p>
          <time dateTime={m.date} title={fullTime(m.date)} className="mt-0.5 text-[11px] text-mute">
            {messageTime(m.date)}
          </time>
        </li>
      ))}
      <li ref={end} aria-hidden />
    </ul>
  )
}
