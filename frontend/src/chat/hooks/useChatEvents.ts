import { useEffect, useRef } from 'react'
import type { ChatEvent } from '../services/chatService'

// What the server pushes about the player's conversations. The browser reopens the stream by itself.
export function useChatEvents(onEvent: (event: ChatEvent) => void) {
  const latest = useRef(onEvent)
  latest.current = onEvent

  useEffect(() => {
    const source = new EventSource('/api/chat-events')
    source.onmessage = (e) => latest.current(JSON.parse(e.data))
    return () => source.close()
  }, [])
}
