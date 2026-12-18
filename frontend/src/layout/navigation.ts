import { BarChart3, Medal, MessageCircle, Swords, Trophy, User, Users } from 'lucide-react'

export const navigation = [
  { to: '/jouer', label: 'Jouer', icon: Swords, guest: true },
  { to: '/classement', label: 'Classement', icon: Trophy },
  { to: '/tournois', label: 'Tournois', icon: Medal },
  { to: '/statistiques', label: 'Données', icon: BarChart3 },
  { to: '/amis', label: 'Amis', icon: Users },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/profil', label: 'Profil', icon: User },
]

export const isActive = (to: string, pathname: string) => pathname.startsWith(to) || (to === '/jouer' && pathname === '/partie')
