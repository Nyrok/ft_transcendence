import { coach } from './coach'
import { CoachFace } from './CoachFace'
import { OPENING_LINE } from './comment'
import type { Remark } from './remarks'

const bubble = 'relative min-h-14 w-full rounded-xl rounded-bl-none bg-raised px-3 py-2.5 text-[0.95rem] font-medium leading-snug'
const tail = 'before:absolute before:-left-1.5 before:bottom-0 before:border-b-8 before:border-l-8 before:border-b-raised before:border-l-transparent'

export function CoachFeed({ remarks, rage, onGoTo }: { remarks: Remark[]; rage: number; onGoTo: (ply: number) => void }) {
  const [previous, current] = [remarks.at(-2), remarks.at(-1)]
  return (
    <div className="flex items-end gap-2.5 border-t border-line px-4 py-3" aria-live="polite">
      <CoachFace level={rage} fixed />
      <div className="grid min-w-0 flex-1 justify-items-start gap-1.5">
        <p className="text-xs font-semibold">{coach.name}</p>
        {previous && (
          <button onClick={() => onGoTo(previous.ply)} title="Revenir à ce coup" className="rounded-lg bg-raised/60 px-2.5 py-1.5 text-left text-xs leading-snug text-mute hover:bg-raised hover:text-paper">
            {previous.text}
          </button>
        )}
        <p className={`${bubble} ${tail}`}>{current?.text ?? OPENING_LINE}</p>
      </div>
    </div>
  )
}
