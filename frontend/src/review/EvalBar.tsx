import type { Color } from 'chess.js'
import { MATE } from './search'

type Props = { cp: number; delivered?: boolean; flipped?: boolean }

// `cp` is in centipawns for White. The search only sees a mate one move ahead, hence M1.
export function EvalBar({ cp, delivered = false, flipped = false }: Props) {
  const mate: Color | null = Math.abs(cp) >= MATE ? (cp > 0 ? 'w' : 'b') : null
  const ahead: Color = cp >= 0 ? 'w' : 'b'
  const whiteShare = mate ? (mate === 'w' ? 100 : 0) : 50 + 45 * Math.tanh(cp / 400)
  const label = mate ? (delivered ? '#' : 'M1') : (Math.abs(cp) / 100).toFixed(1)
  const side = ahead === 'w' ? 'Blancs' : 'Noirs'
  const whiteAtBottom = !flipped

  return (
    <div
      role="img"
      aria-label={mate ? `Mat pour les ${side}` : `Évaluation : ${label} pour les ${side}`}
      className={`relative flex w-5 shrink-0 overflow-hidden rounded-sm bg-[#3a3a3a] text-[9px] font-bold ${whiteAtBottom ? 'flex-col-reverse' : 'flex-col'}`}
    >
      <div className="bg-[#f1efea] transition-[height] duration-500 ease-out motion-reduce:transition-none" style={{ height: `${whiteShare}%` }} />
      <span className={`absolute inset-x-0 text-center ${(ahead === 'w') === whiteAtBottom ? 'bottom-1' : 'top-1'} ${ahead === 'w' ? 'text-ink' : 'text-paper'}`}>{label}</span>
    </div>
  )
}
