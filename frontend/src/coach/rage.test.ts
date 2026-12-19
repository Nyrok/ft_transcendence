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

const order = laserOrder(game.board().flat().filter((piece) => piece !== null), 'w', 'h5')
check('lasers the blundered piece first', order[0] === 'h5')
check('lasers every piece once', order.length === 32 && new Set(order).size === 32)
const colorAt = (square: string) => game.get(square as never)!.color
check('burns the player’s pieces before its own', order.map(colorAt).join('') === 'w'.repeat(16) + 'b'.repeat(16))
check('keeps each king for the end of its side', order[15] === 'e1' && order[31] === 'e8')
check('waits three seconds after the first shot', laserDelay(1) >= 3000)
check('fires faster and faster', laserDelay(1) > laserDelay(5) && laserDelay(5) > laserDelay(12))
check('never fires faster than the eye can follow', laserDelay(100) >= 60)
