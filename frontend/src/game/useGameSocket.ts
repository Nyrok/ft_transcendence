import { useEffect, useRef, useState } from 'react'

type Handlers = Record<string, (message: any) => void>

const RETRY_MS = 1500
const SESSION_OPENED_ELSEWHERE = 4000
const socketUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`

// One socket to the game server, reopened when it drops. `onOpen` runs on every (re)connection.
export function useGameSocket(onOpen: () => void, handlers: Handlers) {
  const socket = useRef<WebSocket | null>(null)
  const [connected, setConnected] = useState(false)
  // Always the handlers of the latest render, so they see the current state.
  const latest = useRef({ onOpen, handlers })
  latest.current = { onOpen, handlers }

  const send = (message: object) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message))
  }

  useEffect(() => {
    let stopped = false
    let retry: ReturnType<typeof setTimeout>

    function connect() {
      const ws = new WebSocket(socketUrl())
      socket.current = ws
      ws.onopen = () => {
        setConnected(true)
        latest.current.onOpen()
      }
      ws.onclose = (e) => {
        setConnected(false)
        if (!stopped && e.code !== SESSION_OPENED_ELSEWHERE) retry = setTimeout(connect, RETRY_MS)
      }
      ws.onmessage = (e) => {
        const message = JSON.parse(e.data)
        latest.current.handlers[message.t]?.(message)
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retry)
      const ws = socket.current!
      ws.onmessage = null
      // Closing a socket that is still connecting logs a browser warning.
      if (ws.readyState === WebSocket.CONNECTING) ws.onopen = () => ws.close()
      else ws.close()
    }
  }, [])

  return { connected, send }
}
