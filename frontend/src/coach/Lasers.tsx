import { useLayoutEffect, useState } from 'react'

const EYES = [0.4, 0.61] // across the staring face
const EYE_HEIGHT = 0.36

type Beam = { eyes: number[]; from: number; x: number; y: number }

// Two beams from the coach's eyes to the square just hit. `shot` restarts the flash.
export function Lasers({ target, shot }: { target?: string; shot: number }) {
  const [beam, setBeam] = useState<Beam | null>(null)

  useLayoutEffect(() => {
    const face = document.querySelector('[data-coach-eyes]')?.getBoundingClientRect()
    const piece = target && document.querySelector(`[data-piece="${target}"]`)?.getBoundingClientRect()
    if (!face || !piece) return setBeam(null)
    setBeam({ eyes: EYES.map((eye) => face.left + face.width * eye), from: face.top + face.height * EYE_HEIGHT, x: piece.left + piece.width / 2, y: piece.top + piece.height / 2 })
  }, [shot])

  if (!beam) return null
  return (
    <svg key={shot} className="pointer-events-none fixed inset-0 z-30 size-full animate-[zap_0.28s_ease-out_forwards]" aria-hidden>
      {['#ff2a2a', '#fff'].map((color, core) =>
        beam.eyes.map((eye) => (
          <line key={`${color}${eye}`} x1={eye} y1={beam.from} x2={beam.x} y2={beam.y} stroke={color} strokeWidth={core ? 2 : 7} strokeLinecap="round" style={{ filter: core ? undefined : 'drop-shadow(0 0 6px #ff2a2a)' }} />
        )),
      )}
      <circle cx={beam.x} cy={beam.y} r="26" fill="#ffd9a0" style={{ filter: 'drop-shadow(0 0 14px #ff2a2a)' }} />
    </svg>
  )
}
