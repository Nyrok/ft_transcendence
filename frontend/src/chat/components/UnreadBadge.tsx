import { usePolled } from '../../api/usePolled'
import { conversationsPath, type Conversation } from '../services/chatService'

// Unread messages, shown next to the Messages link.
export function UnreadBadge() {
  const [conversations] = usePolled<Conversation[]>(conversationsPath)
  const unread = conversations?.reduce((sum, c) => sum + c.unread, 0) ?? 0
  if (!unread) return null
  return (
    <span className="ml-auto text-xs text-accent max-md:hidden" aria-label={`${unread} messages non lus`}>
      {unread}
    </span>
  )
}
