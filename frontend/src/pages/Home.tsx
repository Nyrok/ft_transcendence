import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Chess } from 'chess.js'
import Board from '../components/Board'
import { Footer, OnlineDot, PublicHeader, btn, card, eyebrow } from '../components/ui'
import { ONLINE, features, liveGame } from '../lib/data'

export default function Home() {
  const { game, last } = useMemo(() => {
    const g = new Chess()
    liveGame.moves.slice(0, 7).forEach((m) => g.move(m))
    const h = g.history({ verbose: true }).at(-1)!
    return { game: g, last: { from: h.from, to: h.to } }
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 sm:px-8">
        <section className="grid items-center gap-12 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div>
            <p className={`${eyebrow} inline-block rounded-lg bg-plum-card px-3 py-2`}>Le club d’échecs de votre génération</p>
            <h1 className="mt-7 text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
              Chaque partie commence par un premier coup.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-lilac-muted sm:text-xl">
              Une partie entre deux cours, une rivalité entre amis, un tournoi le jeudi soir. Jouez en ligne ou contre l’IA, et
              regardez progresser votre ELO.
            </p>
            <div className="mt-9 grid gap-3 sm:grid-cols-2">
              <Link to="/inscription" className={btn('primary', 'lg')}>
                Créer un compte →
              </Link>
              <Link to="/connexion" className={btn('secondary', 'lg')}>
                Se connecter
              </Link>
            </div>
            <p className="mt-8 flex items-center gap-4 text-sm text-lilac-muted">
              <span className="flex items-center gap-2 rounded-lg bg-plum-card px-3 py-2 font-bold text-gold">
                <OnlineDot /> {ONLINE.toLocaleString('fr-FR')}
              </span>
              joueurs en ligne · gratuit, sans publicité
            </p>
          </div>

          <figure className={`${card} p-6`}>
            <figcaption className="mb-5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-lilac-muted">Partie du moment</span>
              <span className="rounded-lg bg-plum-raised px-3 py-2 text-xs font-bold text-gold">BLITZ · 3+2</span>
            </figcaption>
            <Board game={game} lastMove={last} />
            <div className="mt-5 flex items-center justify-between">
              <p className="font-semibold">
                {liveGame.white.name} <span className="font-normal text-lilac-muted">{liveGame.white.elo.toLocaleString('fr-FR')}</span>
              </p>
              <span className="text-2xl font-bold tabular-nums text-gold">02:46</span>
            </div>
          </figure>
        </section>

        <section className={`${card} grid gap-8 p-8 sm:grid-cols-3`} aria-label="Le club en chiffres">
          {[
            ['64', 'cases, des possibilités infinies'],
            ['3', 'cadences pour votre rythme'],
            ['100 %', 'plaisir de jouer ensemble'],
          ].map(([n, t]) => (
            <div key={n}>
              <p className="text-4xl font-bold text-gold">{n}</p>
              <p className="mt-1 text-sm text-lilac-muted">{t}</p>
            </div>
          ))}
        </section>

        <section className="py-20">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">Tout pour aimer votre prochaine partie.</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <article key={f.title} className={`${card} p-8`}>
                <p className="text-sm font-bold text-gold">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-5 text-2xl font-bold">{f.title}</h3>
                <p className="mt-5 leading-relaxed text-lilac-muted">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-20 rounded-2xl bg-plum-raised p-8 sm:p-12">
          <h2 className="text-4xl font-bold tracking-tight">Votre place au club vous attend.</h2>
          <p className="mt-5 text-lg text-lilac-muted">Pas besoin d’être grand maître pour faire de belles parties.</p>
          <Link to="/inscription" className={`${btn('primary', 'lg')} mt-8`}>
            Rejoindre 64 gratuitement
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  )
}
