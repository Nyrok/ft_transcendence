import type { FastifyReply } from 'fastify'
import { listen } from './events.ts'

const HEARTBEAT_MS = 20_000
const open = new Set<() => void>()

export const closeStreams = () => open.forEach((close) => close())

// Server-sent events: one long answer the browser keeps open, so several tabs can listen at once.
export function streamTo(reply: FastifyReply, userId: number) {
  reply.hijack()
  const { raw } = reply
  raw.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' })
  raw.write(': connected\n\n')

  const stopListening = listen(userId, (event) => raw.write(`data: ${JSON.stringify(event)}\n\n`))
  const heartbeat = setInterval(() => raw.write(': ping\n\n'), HEARTBEAT_MS)
  const close = () => {
    clearInterval(heartbeat)
    stopListening()
    open.delete(close)
    if (!raw.writableEnded) raw.end()
  }
  open.add(close)
  raw.on('close', close)
}
