import { useMemo } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Chess } from 'chess.js'
import { ChevronRight, Globe, Medal, Trophy, Users } from 'lucide-react'
import Board from '../components/Board'
import { MoveBadge, PublicHeader, btn } from '../components/ui'
import { useAuth } from '../lib/auth'
import { coach, liveGame } from '../lib/data'
import { RATINGS, ratingLabel } from '../lib/review'

const more = [
  { icon: Trophy, title: 'Un classement ELO', text: 'Chaque partie en ligne fait monter ou descendre votre ELO, et les vingt meilleurs joueurs sont affichés.' },
  { icon: Medal, title: 'Des tournois', text: 'Créez un tournoi à élimination directe pour 4 ou 8 joueurs. Il démarre quand il est complet et le tableau se remplit au fil des matchs.' },
  { icon: Users, title: 'Vos amis', text: 'Ajoutez des joueurs en amis pour voir qui est en ligne et qui est en pleine partie.' },
]

/** Public landing: play right away, then what the site gives a player. */
export default function Home() {
  const { user } = useAuth()
  const { game, last } = useMemo(() => {
    const g = new Chess()
    liveGame.moves.slice(0, 7).forEach((m) => g.move(m))
    const h = g.history({ verbose: true }).at(-1)!
    return { game: g, last: { from: h.from, to: h.to } }
  }, [])

  if (user) return <Navigate to="/jouer" replace />

  const choice = 'flex items-center gap-4 rounded-lg px-5 py-4 text-left transition'
  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-5">
        <section className="grid items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:py-14">
          <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-12rem))] max-lg:order-last">
            <Board game={game} lastMove={last} mark="book" />
          </div>
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">Jouez aux échecs et voyez ce que valait chaque coup.</h1>
            <p className="mt-4 text-base text-mute">Une partie se lance en un clic, sans compte, contre {coach.name}. Avec un compte, vous jouez contre d’autres joueurs.</p>
            <div className="mt-7 grid gap-3">
              <Link to="/partie?mode=ia&cadence=rapide" className={`${choice} bg-accent text-ink hover:brightness-110`}>
                <img src={coach.avatar} alt="" className="size-12 shrink-0 rounded-full object-cover" />
                <span className="flex-1">
                  <span className="block text-lg font-extrabold leading-tight">Jouer contre {coach.name}</span>
                  <span className="text-sm font-medium opacity-80">Sans compte, il commente vos coups</span>
                </span>
                <ChevronRight className="size-5 shrink-0" />
              </Link>
              <Link to="/inscription" className={`${choice} bg-panel hover:bg-raised`}>
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-raised">
                  <Globe className="size-6" />
                </span>
                <span className="flex-1">
                  <span className="block text-lg font-extrabold leading-tight">Jouer en ligne</span>
                  <span className="text-sm text-mute">Parties classées, tournois et amis, avec un compte gratuit</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-mute" />
              </Link>
            </div>
          </div>
        </section>

        <section className="grid items-center gap-8 border-t border-line py-12 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight">Chaque coup reçoit une note</h2>
            <p className="mt-3 text-base text-mute">
              Vous voyez tout de suite quels coups étaient bons et lesquels vous ont coûté une pièce. Contre {coach.name} la note arrive pendant la partie ; en ligne, elle
              arrive à la fin pour que personne ne soit aidé.
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
            {RATINGS.map((r) => (
              <li key={r} className="flex items-center gap-2.5 font-medium">
                <MoveBadge rating={r} className="size-7" />
                {ratingLabel[r]}
              </li>
            ))}
          </ul>
        </section>

        <section className="grid items-center gap-8 border-t border-line py-12 lg:grid-cols-2">
          <div className="flex items-end gap-3 lg:order-last">
            <img src={coach.avatar} alt="" className="size-16 shrink-0 rounded-full object-cover" />
            <div className="grid justify-items-start gap-2">
              <p className="rounded-lg bg-raised/60 px-3 py-2 text-sm text-mute">Un seul coup gardait l’avantage dans cette position et c’est celui que tu as joué.</p>
              <p className="rounded-xl rounded-bl-none bg-raised px-4 py-3 text-base font-medium">Tu viens de laisser une pièce en prise, je n’ai plus qu’à me servir.</p>
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight">Un adversaire qui vous dit ce qu’il pense</h2>
            <p className="mt-3 text-base text-mute">
              {coach.name} joue contre vous et réagit à vos coups, les bons comme les mauvais. En revenant sur un coup de la partie, vous retrouvez ce qu’il en avait dit.
            </p>
          </div>
        </section>

        <section className="grid gap-8 border-t border-line py-12 sm:grid-cols-3">
          {more.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="size-6 text-accent" />
              <h2 className="mt-3 text-lg font-extrabold tracking-tight">{title}</h2>
              <p className="mt-1.5 text-mute">{text}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-10">
          <p className="text-xl font-extrabold tracking-tight">Le compte est gratuit et il n’y a pas de publicité.</p>
          <Link to="/inscription" className={btn('primary', 'lg')}>
            Créer un compte
            <ChevronRight />
          </Link>
        </section>
      </main>
    </div>
  )
}
