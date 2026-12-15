import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'

export function MoveNav({ ply, last, onGoTo }: { ply: number; last: number; onGoTo: (ply: number) => void }) {
  const steps = [
    { icon: ChevronFirst, label: 'Début', to: 0 },
    { icon: ChevronLeft, label: 'Coup précédent', to: ply - 1 },
    { icon: ChevronRight, label: 'Coup suivant', to: ply + 1 },
    { icon: ChevronLast, label: 'Position actuelle', to: last },
  ]
  return (
    <div className="grid grid-cols-4 border-t border-line">
      {steps.map(({ icon: Icon, label, to }) => (
        <button key={label} aria-label={label} title={label} className="grid h-9 place-items-center text-mute hover:bg-raised hover:text-paper" onClick={() => onGoTo(to)}>
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  )
}
