import { Chess } from 'chess.js'
import { blunders, laserDelay, laserOrder } from './rage.ts'

function check(name: string, ok: boolean) {
  if (!ok) throw new Error(`FAIL ${name}`)
  console.log(`ok ${name}`)
}

const game = new Chess()
for (const san of ['e4', 'e5', 'Qh5', 'Nc6']) game.move(san)
const history = game.history({ verbose: true })
const rated = (...ratings: string[]) => ratings.map((rating) => ({ rating })) as never
check('counts the player’s blunders only', blunders(history, rated('blunder', 'blunder', 'good', 'blunder'), 'w') === 1)
check('ignores moves not reviewed yet', blunders(history, rated('blunder'), 'w') === 1)

const order = laserOrder(game.board().flat().filter((piece) => piece !== null), 'h5')
check('lasers the blundered piece first', order[0] === 'h5')
check('lasers every piece once', order.length === 32 && new Set(order).size === 32)
check('keeps the kings for the end', order.slice(-2).sort().join() === 'e1,e8')
check('fires faster and faster', laserDelay(0) > laserDelay(5) && laserDelay(5) > laserDelay(12))
check('never fires faster than the eye can follow', laserDelay(100) >= 60)
