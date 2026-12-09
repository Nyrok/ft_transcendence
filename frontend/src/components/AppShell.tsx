import { useState, type ReactNode } from 'react'
import { AppHeader, Avatar, Dialog, Footer, btn, type Panel } from './ui'
import { useAuth } from '../lib/auth'
import { friends, leaderboard, stats, tournament } from '../lib/data'

/** Logged-in layout. Tournois, Classement, Profil and Amis open as dialogs, as in the Figma. */
export default function AppShell({ children }: { children: (open: (p: Panel) => void) => ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null)
  const [registered, setRegistered] = useState(false)
  const { user } = useAuth()
  const close = () => setPanel(null)

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader onOpen={setPanel} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8">{children(setPanel)}</main>
      <Footer />

      <Dialog open={panel === 'tournoi'} onClose={close} title={registered ? 'Vous êtes inscrit !' : tournament.name}>
        <p>
          {tournament.when}
          <br />
          {tournament.cadence}
          <br />
          {tournament.players + (registered ? 1 : 0)} joueurs inscrits
        </p>
        <p>Un tournoi amical pour tous les niveaux. Le classement se construit au fil des parties.</p>
        {registered ? (
          <button className={btn('primary', 'lg')} onClick={close}>
            Retour au club
          </button>
        ) : (
          <>
            <button className={btn('primary', 'lg')} onClick={() => setRegistered(true)}>
              S’inscrire au tournoi
            </button>
            <button className={btn('secondary', 'lg')} onClick={close}>
              Annuler
            </button>
          </>
        )}
      </Dialog>

      <Dialog open={panel === 'classement'} onClose={close} title="Le classement du club">
        <ol className="grid gap-1">
          {leaderboard.map((p, i) => (
            <li
              key={p.name}
              className={`flex justify-between rounded-lg px-3 py-2 ${p.name === user?.pseudo ? 'bg-plum-raised text-lilac' : ''}`}
            >
              <span>
                <span className="mr-3 tabular-nums text-gold">{i + 1}.</span>
                {p.name}
              </span>
              <span className="tabular-nums">{p.elo.toLocaleString('fr-FR')}</span>
            </li>
          ))}
        </ol>
        <button className={btn('primary', 'lg')} onClick={close}>
          Retour au club
        </button>
      </Dialog>

      <Dialog open={panel === 'profil'} onClose={close} title="Votre progression">
        <p>
          {user?.pseudo} · ELO Blitz {user?.elo.toLocaleString('fr-FR')}
        </p>
        <p>
          {stats.games} parties · {stats.wins} victoires · {stats.draws} nulles · {stats.losses} défaites
          <br />
          {Math.round((stats.wins / stats.games) * 100)} % de victoires
          <br />
          +{stats.month} ELO ce mois-ci
        </p>
        <p>Votre meilleur classement : {stats.best.toLocaleString('fr-FR')}</p>
        <button className={btn('primary', 'lg')} onClick={close}>
          Retour au club
        </button>
      </Dialog>

      <Dialog open={panel === 'amis'} onClose={close} title="Vos amis, à un coup près.">
        <ul className="grid gap-2">
          {friends.map((f) => (
            <li key={f.name} className="flex items-center gap-3 rounded-xl bg-plum-deep/60 p-3">
              <Avatar name={f.name} size="sm" />
              <span className="flex-1">
                <span className="block font-semibold text-lilac">{f.name}</span>
                <span className="text-xs">
                  {f.elo.toLocaleString('fr-FR')} · {f.status}
                </span>
              </span>
              <button className={btn('secondary')} disabled={f.status !== 'Disponible'} aria-label={`Inviter ${f.name} à jouer`}>
                Inviter
              </button>
            </li>
          ))}
        </ul>
        <button className={btn('primary', 'lg')} onClick={close}>
          Retour au club
        </button>
      </Dialog>
    </div>
  )
}
