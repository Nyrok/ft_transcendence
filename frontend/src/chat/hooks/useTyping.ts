import { useEffect, useRef, useState } from 'react'
import { sayTyping } from '../services/chatService'

const SHOWN_MS = 3000
const SEND_EVERY_MS = 2000

// "Typing" is shown for a few seconds after the last sign of it, and sent at most every two seconds.
export function useTyping(pseudo: string) {
  const [theirs, setTheirs] = useState(false)
  const hide = useRef<ReturnType<typeof setTimeout>>(undefined)
  const lastSent = useRef(0)
  useEffect(() => () => clearTimeout(hide.current), [])

  return {
    theirs,
    heard() {
      setTheirs(true)
      clearTimeout(hide.current)
      hide.current = setTimeout(() => setTheirs(false), SHOWN_MS)
    },
    stopped: () => setTheirs(false),
    mine() {
      if (Date.now() - lastSent.current < SEND_EVERY_MS) return
      lastSent.current = Date.now()
      sayTyping(pseudo)
    },
  }
}
