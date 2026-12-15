import { Dialog } from '../ui/Dialog'
import { btn } from '../ui/button'

type Props = { open: boolean; title: string; text: string; confirm: string; onConfirm: () => void; onClose: () => void }

export function ConfirmDialog({ open, title, text, confirm, onConfirm, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p>{text}</p>
      <div className="flex gap-2">
        <button
          className={`${btn('primary')} flex-1`}
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {confirm}
        </button>
        <button className={`${btn('secondary')} flex-1`} onClick={onClose}>
          Annuler
        </button>
      </div>
    </Dialog>
  )
}
