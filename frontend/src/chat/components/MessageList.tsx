import { useEffect, useRef } from 'react'
import { Check, CheckCheck } from 'lucide-react'
import { fullTime, messageTime, type Message } from '../services/chatService'
import { InviteCard } from './InviteCard'
import { Notice } from './Notice'

function Receipt({ read }: { read: boolean }) {
  const Icon = read ? CheckCheck : Check
  return (
    <span className={`flex items-center gap-0.5 ${read ? 'text-accent' : ''}`}>
      <Icon className="size-3" />
      {read ? 'Lu' : 'Envoyé'}
    </span>
  )
}

export function MessageList({ messages, pseudo, typing }: { messages: Message[]; pseudo: string; typing: boolean }) {
  const end = useRef<HTMLLIElement>(null)
  const lastId = messages.at(-1)?.id
  const lastMine = messages.filter((m) => m.mine && m.kind !== 'notice').at(-1)?.id
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lastId, typing])

  return (
    <ul className="grid flex-1 content-start gap-2 overflow-y-auto p-4" aria-live="polite">
      {messages.length === 0 && <li className="text-mute">Aucun message.</li>}
      {messages.map((message) =>
        message.kind === 'notice' ? (
          <Notice key={message.id} message={message} />
        ) : (
          <li key={message.id} className={`flex max-w-[80%] flex-col ${message.mine ? 'items-end justify-self-end' : 'items-start justify-self-start'}`}>
            {message.kind === 'invite' ? (
              <InviteCard message={message} pseudo={pseudo} />
            ) : (
              <p className={`whitespace-pre-wrap break-words rounded-lg px-3 py-2 ${message.mine ? 'bg-accent text-ink' : 'bg-raised'}`}>{message.text}</p>
            )}
            <span className="mt-0.5 flex items-center gap-2 text-[11px] text-mute">
              <time dateTime={message.date} title={fullTime(message.date)}>
                {messageTime(message.date)}
              </time>
              {message.id === lastMine && <Receipt read={message.read} />}
            </span>
          </li>
        ),
      )}
      {typing && <li className="justify-self-start text-xs italic text-mute">{pseudo} écrit…</li>}
      <li ref={end} aria-hidden />
    </ul>
  )
}
