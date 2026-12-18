import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import type { Message } from '../services/chatService'

export function Notice({ message }: { message: Message }) {
  const text = (
    <>
      <Bell className="size-3.5 shrink-0" />
      {message.text}
    </>
  )
  const style = 'flex items-center gap-1.5 rounded-full bg-raised/60 px-3 py-1 text-xs text-mute'
  return (
    <li className="justify-self-center">
      {message.data ? (
        <Link to={message.data} className={`${style} hover:text-paper`}>
          {text}
        </Link>
      ) : (
        <p className={style}>{text}</p>
      )}
    </li>
  )
}
