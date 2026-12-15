import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

// Native <dialog>: focus trap, Escape and backdrop come from the browser.
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      // The close event also fires when the parent closed the dialog itself.
      onClose={() => open && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="dialog-title"
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-md border border-line bg-panel p-5 text-paper"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <button onClick={onClose} aria-label="Fermer" className="-mr-1.5 -mt-1 grid size-8 place-items-center rounded text-mute hover:bg-raised hover:text-paper">
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 grid gap-3 text-mute">{children}</div>
    </dialog>
  )
}
