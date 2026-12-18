import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export const playerPath = (pseudo: string) => `/joueurs/${encodeURIComponent(pseudo)}`

// A player's name that opens their public profile.
export function PlayerLink({ pseudo, className = '', children }: { pseudo: string; className?: string; children?: ReactNode }) {
  return (
    <Link to={playerPath(pseudo)} className={`hover:text-accent hover:underline ${className}`}>
      {children ?? pseudo}
    </Link>
  )
}
