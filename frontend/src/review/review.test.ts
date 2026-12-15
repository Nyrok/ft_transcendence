import { Chess } from 'chess.js'
import { classify } from './classify.ts'
import { estimateElo } from './estimateElo.ts'
import { MATE, scoreMoves } from './search.ts'

function check(name: string, ok: boolean) {
  if (!ok) throw new Error(`FAIL ${name}`)
  console.log(`ok ${name}`)
}

const rate = (line: string) => {
  const sans = line.split(' ')
  return classify(sans, sans.length - 1)
}

check('book move', rate('e4 e5 Nf3').rating === 'book')
check('opening is named on its last move', rate('e4 e5 Nf3 Nc6 Bc4 Bc5').opening === 'Une Italienne')
check('hanging a bishop is a blunder', rate('e4 e5 Nf3 Nc6 Bc4 Nf6 Ba6').rating === 'blunder')
check('hanging the queen is a blunder', rate('e4 e5 Qh5 Nc6 Qxf7+').rating === 'blunder')
check('taking a free piece is not bad', ['best', 'great', 'excellent'].includes(rate('e4 e5 Nf3 Nc6 Bc4 Nf6 Ba6 bxa6').rating))
check('ignoring a free piece is a miss', rate('e4 e5 Nf3 Nc6 Bc4 Nf6 Ba6 h6').rating === 'miss')
check('a quiet developing move is fine', ['best', 'excellent', 'good'].includes(rate('e4 e5 Nf3 Nc6 Bc4 Nf6 d3 h6 Nc3').rating))
check('only legal move is forced', rate('e4 f5 Qh5+ g6').rating === 'forced')

const mate = new Chess()
for (const san of 'f3 e5 g4'.split(' ')) mate.move(san)
check('mate in one is the top move', scoreMoves(mate)[0].move.san === 'Qh4#')

check('hanging a bishop shows on the evaluation, for White', rate('e4 e5 Nf3 Nc6 Bc4 Nf6 Ba6').eval < -200 && rate('e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 Nc3 Ba3').eval > 200)
check('a delivered mate is a mate score for the winner', rate('f3 e5 g4 Qh4#').eval === -MATE)
check('clean game is worth more than a messy one', estimateElo(Array(6).fill({ rating: 'best', loss: 0 }))! > estimateElo(Array(6).fill({ rating: 'blunder', loss: 5 }))!)

const mid = new Chess('r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 9')
const t = performance.now()
scoreMoves(mid)
console.log(`middlegame scoring: ${Math.round(performance.now() - t)} ms`)
