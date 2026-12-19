import { Chess } from 'chess.js'
import { chooseMove } from './choose.ts'
import { search } from './search.ts'

function check(name: string, ok: boolean) {
  if (!ok) throw new Error(`FAIL ${name}`)
  console.log(`ok ${name}`)
}

const position = (moves: string) => {
  const game = new Chess()
  for (const san of moves.split(' ')) game.move(san)
  return game
}
const best = (game: Chess) => search(game, 3, 160, 5000)[0].move.san
const never = () => 0.99 // never slips, and takes the last of the acceptable moves
const always = () => 0 // always slips, and takes the first move

check('plays a mate in one', best(position('f3 e5 g4')) === 'Qh4#')
check('takes a free queen', best(position('e4 e5 Qh5 Nc6 Qxe5+')) === 'Nxe5')
check('sees a mate in two', best(new Chess('7k/8/5K2/8/8/8/8/6R1 w - - 0 1')) === 'Kf7')
check('does not hang its queen', !['Qh4', 'Qg5'].includes(best(position('e4 e5 Nf3 Qf6 Nc3'))))
check('never passes up a mate, even when it slips', chooseMove(position('f3 e5 g4'), always) === 'Qh4#')

check('answers 1.e4 from its opening book', ['e5', 'c5', 'e6', 'c6', 'd5'].includes(chooseMove(position('e4'))!))

const quiet = position('e4 e5 Nf3 Nc6 Bc4 Bc5 d3 h6')
const scored = search(quiet, 3, 160, 5000)
const chosen = chooseMove(quiet, never)!
check('a normal move stays close to the best', scored.find((s) => s.move.san === chosen)!.score >= scored[0].score - 30)
const slip = new Set(Array.from({ length: 12 }, (_, i) => chooseMove(position('e4 e5 Nf3 Nc6 Bc4 Bc5 d3 h6'), () => (i % 12) / 12 * 0.11)))
check('it varies its moves', slip.size > 1)

const middlegame = new Chess('r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 9')
const started = performance.now()
search(middlegame, 3, 160, 900)
console.log(`middlegame search: ${Math.round(performance.now() - started)} ms`)
