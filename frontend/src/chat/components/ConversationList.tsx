import { NavLink } from 'react-router-dom'
import { Avatar } from '../../ui/Avatar'
import { StatusDot } from '../../ui/Presence'
import { chatPagePath, messageTime, type Conversation } from '../services/chatService'

export function ConversationList({ conversations }: { conversations: Conversation[] }) {
  if (conversations.length === 0) return <p className="px-1 py-3 text-mute">Aucune conversation pour l’instant.</p>
  return (
    <ul className="grid gap-1">
      {conversations.map((c) => (
        <li key={c.pseudo}>
          <NavLink
            to={chatPagePath(c.pseudo)}
            className={({ isActive }) => `flex items-center gap-3 rounded-md px-2.5 py-2 ${isActive ? 'bg-raised' : 'hover:bg-panel'}`}
          >
            <span className="relative">
              <Avatar name={c.pseudo} src={c.avatar} size="sm" />
              <span className="absolute -bottom-0.5 -right-0.5 flex rounded-full bg-ink p-0.5">
                <StatusDot status={c.status} />
              </span>
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="flex items-baseline gap-2">
                <span className={`min-w-0 flex-1 truncate ${c.unread ? 'font-bold' : 'font-medium'}`}>{c.pseudo}</span>
                <span className="text-xs text-mute">{messageTime(c.last.date)}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className={`min-w-0 flex-1 truncate text-xs ${c.unread ? 'text-paper' : 'text-mute'}`}>
                  {c.last.mine && 'Vous : '}
                  {c.last.text}
                </span>
                {c.unread > 0 && (
                  <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold text-ink" aria-label={`${c.unread} non lus`}>
                    {c.unread}
                  </span>
                )}
              </span>
            </span>
          </NavLink>
        </li>
      ))}
    </ul>
  )
}
