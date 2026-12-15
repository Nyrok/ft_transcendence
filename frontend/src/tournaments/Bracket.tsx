import { MatchCard } from './MatchCard'
import { roundName, type Detail } from './tournament'

export function Bracket({ tournament }: { tournament: Detail }) {
  const rounds = [...new Set(tournament.matches.map((match) => match.round))].map((round) => tournament.matches.filter((match) => match.round === round))
  return (
    <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
      {rounds.map((matches) => (
        <section key={matches[0].round} className="flex min-w-48 flex-1 flex-col">
          <h2 className="mb-2 text-xs font-medium text-mute">{roundName(matches.length)}</h2>
          <ol className="flex flex-1 flex-col justify-around gap-3">
            {matches.map((match) => (
              <MatchCard key={match.id} match={match} tournament={tournament} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
