import { useState } from 'react'
import { Bot, Flag, Globe, Handshake, Medal, Play, Search, Swords, Trophy, Users } from 'lucide-react'
import { AppShell } from '../layout/AppShell'
import { PageTitle } from '../layout/PageTitle'
import { MoveBadge } from '../review/MoveBadge'
import { RATINGS } from '../review/ratings'
import { Avatar } from '../ui/Avatar'
import { btn } from '../ui/button'
import { Dialog } from '../ui/Dialog'
import { Elo } from '../ui/Elo'
import { Field } from '../ui/Field'
import { PlayerLink } from '../ui/PlayerLink'
import { PresenceLabel } from '../ui/Presence'
import { Segmented } from '../ui/Segmented'
import { Loading, Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { Tabs } from '../ui/Tabs'
import { Specimen } from './Specimen'
import { colors, typeScale } from './tokens'

const icons = [Swords, Trophy, Medal, Users, Globe, Bot, Play, Search, Flag, Handshake]
const tabs = [
  { id: 'online' as const, label: 'En ligne', icon: Globe },
  { id: 'ia' as const, label: 'IA', icon: Bot },
]
const sizes = [
  { id: '4' as const, label: '4 joueurs', sub: '2 tours' },
  { id: '8' as const, label: '8 joueurs', sub: '3 tours' },
]
const heading = 'mt-8 text-lg font-extrabold tracking-tight'

export function DesignPage() {
  const [tab, setTab] = useState<'online' | 'ia'>('online')
  const [size, setSize] = useState<'4' | '8'>('4')
  const [open, setOpen] = useState(false)

  return (
    <AppShell>
      <PageTitle title="Design system">Les couleurs, la typographie, les icônes et les composants réutilisés sur tout le site.</PageTitle>

      <h2 className={heading}>Couleurs</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {colors.map(({ token, value, use }) => (
          <li key={token}>
            <span className="block h-12 rounded border border-line" style={{ background: value }} />
            <span className="mt-1.5 block font-semibold">{token}</span>
            <span className="block text-xs text-mute">
              {value} · {use}
            </span>
          </li>
        ))}
      </ul>

      <h2 className={heading}>Typographie</h2>
      <p className="mt-1 text-xs text-mute">Montserrat, chiffres à chasse fixe.</p>
      <ul className="mt-3 grid gap-3">
        {typeScale.map(({ name, className }) => (
          <li key={name} className="flex flex-wrap items-baseline gap-x-4">
            <span className="w-36 shrink-0 text-xs text-mute">{name}</span>
            <span className={className}>Échec et mat en 1244 coups</span>
          </li>
        ))}
      </ul>

      <h2 className={heading}>Icônes</h2>
      <p className="mt-1 text-xs text-mute">Lucide pour l’interface, badges maison pour la note des coups.</p>
      <div className="mt-3 flex flex-wrap gap-4">
        {icons.map((Icon, i) => (
          <Icon key={i} className="size-5" />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {RATINGS.map((rating) => (
          <MoveBadge key={rating} rating={rating} className="size-7" />
        ))}
      </div>

      <h2 className={heading}>Composants</h2>
      <Specimen name="Bouton" file="ui/button.ts">
        <button className={btn('primary')}>
          <Play />
          Principal
        </button>
        <button className={btn('secondary')}>Secondaire</button>
        <button className={btn('ghost')}>Discret</button>
        <button className={btn('primary')} disabled>
          Désactivé
        </button>
        <button className={btn('primary', 'lg')}>Grand</button>
      </Specimen>
      <Specimen name="Avatar" file="ui/Avatar.tsx">
        <Avatar name="alice" size="sm" />
        <Avatar name="bob" />
        <Avatar name="carol" size="xl" />
        <Avatar name="dave" size="lg" />
      </Specimen>
      <Specimen name="ELO" file="ui/Elo.tsx">
        <Elo value={1244} />
        <Elo value={1244} crown className="text-xl" />
      </Specimen>
      <Specimen name="Champ" file="ui/Field.tsx">
        <div className="grid w-full gap-2 sm:grid-cols-2">
          <Field label="Pseudo" name="design-pseudo" hint="3 à 20 caractères" defaultValue="alice" />
          <Field label="Adresse email" name="design-email" error="Adresse email invalide" defaultValue="alice@" />
        </div>
      </Specimen>
      <Specimen name="Message d’état" file="ui/Status.tsx">
        <Status done="Profil mis à jour." />
        <Status error="Ce pseudo est déjà utilisé" />
      </Specimen>
      <Specimen name="Chargement" file="ui/Spinner.tsx">
        <Spinner />
        <Loading />
      </Specimen>
      <Specimen name="Onglets" file="ui/Tabs.tsx">
        <div className="w-full">
          <Tabs tabs={tabs} value={tab} onChange={setTab} />
        </div>
      </Specimen>
      <Specimen name="Choix segmenté" file="ui/Segmented.tsx">
        <div className="w-full max-w-xs">
          <Segmented label="Nombre de joueurs" options={sizes} value={size} onChange={setSize} />
        </div>
      </Specimen>
      <Specimen name="Dialogue" file="ui/Dialog.tsx">
        <button className={btn('secondary')} onClick={() => setOpen(true)}>
          Ouvrir
        </button>
        <Dialog open={open} onClose={() => setOpen(false)} title="Abandonner la partie ?">
          <p>La partie s’arrête et la victoire revient à votre adversaire.</p>
          <button className={btn('primary')} onClick={() => setOpen(false)}>
            Fermer
          </button>
        </Dialog>
      </Specimen>
      <Specimen name="Lien joueur" file="ui/PlayerLink.tsx">
        <PlayerLink pseudo="alice" className="font-semibold" />
      </Specimen>
      <Specimen name="Présence" file="ui/Presence.tsx">
        <PresenceLabel status="playing" />
        <PresenceLabel status="online" />
        <PresenceLabel status="offline" />
      </Specimen>
      <Specimen name="Badge de coup" file="review/MoveBadge.tsx">
        <MoveBadge rating="brilliant" className="size-6" />
        <MoveBadge rating="blunder" className="size-6" />
      </Specimen>
    </AppShell>
  )
}
