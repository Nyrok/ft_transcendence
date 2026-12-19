import { coach } from './coach'
import { FURY } from './rage'

const SIZES = [2.75, 5, 8, 20] // rem, one per rage level
const image = 'absolute inset-0 size-full rounded-full object-cover transition-opacity duration-700'

// The calm face fades into the staring one, and the head grows with the rage. It overflows downwards, over the board.
export function CoachFace({ level, fixed = false }: { level: number; fixed?: boolean }) {
  const size = `${fixed ? 2.5 : SIZES[level]}rem`
  return (
    <span className="relative z-20 h-10 shrink-0 transition-[width] duration-700 ease-out" style={{ width: size }}>
      <span
        data-coach-eyes={fixed ? undefined : ''}
        className={`absolute left-0 top-0 rounded-full transition-[width,height,box-shadow] duration-700 ease-out ${level === FURY ? 'animate-[rage_0.11s_linear_infinite] shadow-[0_0_2.5rem_#ff2a2a] motion-reduce:animate-none' : ''}`}
        style={{ width: size, height: size }}
      >
        <img src={coach.avatar} alt="" className={image} />
        <img src={coach.angry} alt="" className={`${image} ${level ? '' : 'opacity-0'}`} />
      </span>
    </span>
  )
}
