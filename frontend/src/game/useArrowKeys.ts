import { useEffect } from 'react'

const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable]')

export function useArrowKeys(onLeft: () => void, onRight: () => void) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Alt/Cmd + arrow is the browser's own back and forward.
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(e.target)) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      if (e.key === 'ArrowLeft') onLeft()
      else onRight()
    }
    addEventListener('keydown', onKeyDown)
    return () => removeEventListener('keydown', onKeyDown)
  })
}
