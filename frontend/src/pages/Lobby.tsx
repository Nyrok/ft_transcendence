import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { Avatar, OnlineDot, btn, card, eyebrow } from '../components/ui'
import { StatusDot } from '../components/FriendsPanel'
import { useAuth } from '../lib/auth'
import { aiLevels, cadenceLabel, cadences, liveGame, resultLabel, tournament } from '../lib/data'
import { statusLabel, useFriends } from '../services/friends'

export default function Lobby() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [cadence, setCadence] = useState<string>('blitz')
  const [level, setLevel] = useState(2)
  const { stats, history } = user!

  return (
    <AppShell>
      {(open) => (
        <>
          <p className={eyebrow}>Votre club, votre rythme</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">À vous de jouer, {user?.pseudo}.</h1>
          <p className="mt-3 text-lilac-muted">Un nouvel adversaire. Une nouvelle idée. Une belle partie.</p>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_22rem]">
            <div className="grid content-start gap-6">
              <section className={`${card} p-6 sm:p-8`}>
                <p className={eyebrow}>Jouer en ligne</p>
                <h2 className="mt-4 text-3xl font-bold">Une pause ? Une partie.</h2>
                <p className="mt-3 text-lilac-muted">Choisissez votre cadence. On s’occupe de l’adversaire.</p>

                <fieldset className="mt-6 grid gap-3 sm:grid-cols-3">
                  <legend className="sr-only">Cadence</legend>
                  {cadences.map((c) => (
                    <label
                      key={c.id}
                      className={`cursor-pointer rounded-xl border p-5 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold ${
                        cadence === c.id ? 'border-gold bg-plum-raised' : 'border-lilac/10 bg-plum-deep/50 hover:border-lilac/30'
                      }`}
                    >
                      <input type="radio" name="cadence" value={c.id} checked={cadence === c.id} onChange={() => setCadence(c.id)} className="sr-only" />
                      <span className={`text-sm font-semibold ${cadence === c.id ? 'text-gold' : 'text-lilac-muted'}`}>{c.name}</span>
                      <span className="mt-2 block text-3xl font-bold">{c.time}</span>
                      <span className="mt-2 block text-xs text-lilac-muted">{cadence === c.id ? 'Sélectionné' : c.hint}</span>
                    </label>
                  ))}
                </fieldset>

                <button className={`${btn('primary', 'lg')} mt-5 w-full`} onClick={() => navigate(`/partie?mode=online&cadence=${cadence}`)}>
                  Trouver un adversaire →
                </button>

                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <label className="sr-only" htmlFor="ai-level">
                    Niveau de l’IA
                  </label>
                  <select
                    id="ai-level"
                    value={level}
                    onChange={(e) => setLevel(+e.target.value)}
                    className="h-14 rounded-xl border border-lilac/10 bg-plum-deep px-4 text-sm font-semibold text-lilac"
                  >
                    {aiLevels.map((l) => (
                      <option key={l.level} value={l.level}>
                        IA niveau {l.level} · {l.name}
                      </option>
                    ))}
                  </select>
                  <button
                    className={`${btn('secondary', 'lg')} flex-1`}
                    onClick={() => navigate(`/partie?mode=ia&level=${level}&cadence=${cadence}`)}
                  >
                    Jouer contre l’IA
                  </button>
                </div>
                <p className="mt-5 flex items-center gap-2 text-xs text-lilac-muted">
                  <OnlineDot /> 184 joueurs en {cadences.find((c) => c.id === cadence)!.name} · Recherche ≈ 5 secondes
                </p>
              </section>

              <section className={`${card} p-6 sm:p-8`}>
                <div className="flex items-baseline justify-between">
                  <h2 className="text-2xl font-bold">Votre progression</h2>
                  <span className="text-xs text-lilac-muted">Parties en ligne classées</span>
                </div>
                <dl className="mt-6 grid grid-cols-3 gap-4">
                  {[
                    [user?.elo.toLocaleString('fr-FR'), 'ELO'],
                    [`${stats.games ? Math.round((stats.wins / stats.games) * 100) : 0} %`, 'Victoires'],
                    [stats.games, 'Parties'],
                  ].map(([v, l]) => (
                    <div key={l as string}>
                      <dd className="text-3xl font-bold sm:text-4xl">{v}</dd>
                      <dt className="mt-1 text-xs text-lilac-muted">{l}</dt>
                    </div>
                  ))}
                </dl>
                <h3 className="mt-8 text-sm font-semibold text-lilac-muted">Dernières parties</h3>
                <ul className="mt-3 divide-y divide-lilac/10">
                  {history.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <span className="min-w-0 truncate">
                        {h.opponent} <span className="text-lilac-muted">· {cadenceLabel(h.cadence)}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-4">
                        <span className="text-lilac-muted">
                          {new Date(h.date.replace(' ', 'T') + 'Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                        </span>
                        <span className="w-10 text-right tabular-nums text-lilac-muted">{h.delta > 0 ? `+${h.delta}` : h.delta}</span>
                        <span
                          className={`w-20 rounded-md px-2 py-1 text-center text-xs font-semibold ${
                            h.result === 'win' ? 'bg-gold text-plum' : h.result === 'draw' ? 'bg-plum-raised' : 'bg-plum-deep text-lilac-muted'
                          }`}
                        >
                          {resultLabel[h.result]}
                        </span>
                      </span>
                    </li>
                  ))}
                  {history.length === 0 && <li className="py-3 text-sm text-lilac-muted">Pas encore de partie. La première vous attend.</li>}
                </ul>
              </section>
            </div>

            <aside className="grid content-start gap-6">
              <FriendsCard onOpen={() => open('amis')} />

              <section className={`${card} p-6`}>
                <p className={eyebrow}>Le club en direct</p>
                <h2 className="mt-3 text-xl font-bold">La finale de la pause.</h2>
                <p className="mt-3 text-sm text-lilac-muted">
                  {liveGame.white.name} {liveGame.white.elo.toLocaleString('fr-FR')} vs {liveGame.black.name}{' '}
                  {liveGame.black.elo.toLocaleString('fr-FR')}
                </p>
                <p className="mt-4 flex justify-between rounded-xl bg-plum-deep/60 p-4 text-sm">
                  <span>Partie espagnole</span>
                  <span className="text-gold">{liveGame.spectators} spectateurs</span>
                </p>
                <Link to="/partie?mode=direct" className={`${btn('secondary')} mt-4 w-full`}>
                  Regarder la partie →
                </Link>
              </section>

              <section className={`${card} p-6`}>
                <p className={eyebrow}>Tournoi</p>
                <h2 className="mt-3 text-xl font-bold">{tournament.name}</h2>
                <p className="mt-3 text-sm text-lilac-muted">
                  {tournament.when} · {tournament.cadence}
                </p>
                <button className={`${btn('primary')} mt-5 w-full`} onClick={() => open('tournoi')}>
                  Voir le tournoi
                </button>
              </section>
            </aside>
          </div>
        </>
      )}
    </AppShell>
  )
}

/** Online friends, read from the FriendsProvider that AppShell sets up around this content. */
function FriendsCard({ onOpen }: { onOpen: () => void }) {
  const { friends, incoming } = useFriends()
  const online = friends.filter((f) => f.status !== 'offline')
  return (
    <section className={`${card} p-6`}>
      <h2 className="text-xl font-bold">Entre amis</h2>
      <p className="mt-2 text-sm text-gold">
        {online.length} {online.length > 1 ? 'amis' : 'ami'} en ligne
        {incoming.length > 0 && ` · ${incoming.length} ${incoming.length > 1 ? 'demandes' : 'demande'}`}
      </p>
      <ul className="mt-5 grid gap-4">
        {online.map((f) => (
          <li key={f.pseudo} className="flex items-center gap-3">
            <Avatar name={f.pseudo} src={f.avatar} />
            <span className="flex-1">
              <span className="block font-semibold">{f.pseudo}</span>
              <span className="flex items-center gap-1.5 text-xs text-lilac-muted">
                <StatusDot status={f.status} />
                {f.elo.toLocaleString('fr-FR')} · {statusLabel[f.status]}
              </span>
            </span>
            <button
              className="grid size-10 place-items-center rounded-lg bg-plum-raised hover:bg-[#5e4b77]"
              aria-label={`Voir ${f.pseudo} dans vos amis`}
              onClick={onOpen}
            >
              ↗
            </button>
          </li>
        ))}
      </ul>
      <button className={`${btn('secondary')} mt-5 w-full`} onClick={onOpen}>
        Gérer mes amis
      </button>
    </section>
  )
}
