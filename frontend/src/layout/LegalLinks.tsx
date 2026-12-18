import { Link } from 'react-router-dom'

export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Mentions légales" className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute ${className}`}>
      <Link to="/privacy" className="hover:text-paper">
        Privacy Policy
      </Link>
      <Link to="/terms" className="hover:text-paper">
        Terms of Service
      </Link>
      <Link to="/design" className="hover:text-paper">
        Design system
      </Link>
    </nav>
  )
}
