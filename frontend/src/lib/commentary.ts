import type { Move } from 'chess.js'
import type { Review } from './review'

// What the AI coach says about the game it is playing against the user.
// Every line here is ours, written for this site.

const mine: Record<Review['rating'], string[]> = {
  brilliant: ['Sacrifier cette pièce était le meilleur coup, et je ne pensais pas te voir le jouer.', 'Le sacrifice tient la route : si je prends, je perds davantage ensuite.'],
  great: ['Un seul coup gardait l’avantage dans cette position et c’est celui que tu as joué.', 'Les autres coups perdaient du matériel, tu as trouvé celui qui n’en perd pas.'],
  best: ['À ta place, j’aurais joué exactement la même chose.', 'Rien à redire, c’est le meilleur coup de la position.'],
  excellent: ['Très bon coup, à peine moins précis que le meilleur.', 'On pouvait faire un peu mieux, mais l’écart est minuscule.'],
  good: ['Coup correct, la position reste à peu près la même.', 'Ça se joue, même s’il y avait plus ambitieux.'],
  book: [],
  forced: ['C’était ton seul coup légal, tu ne pouvais donc pas te tromper.'],
  inaccuracy: ['Tu lâches un peu de terrain avec ce coup, il existait une suite plus précise.', 'Petite imprécision, tu me laisses récupérer une partie de mon retard.'],
  mistake: ['Ce coup te fait perdre du matériel si je trouve la bonne réponse.', 'Ta position était nettement meilleure avant ce coup.'],
  miss: ['Tu pouvais gagner du matériel sur ce coup et tu as joué ailleurs.', 'Regarde ce que j’avais laissé en prise, je n’aurais pas dû m’en sortir.'],
  blunder: ['Tu viens de laisser une pièce en prise, je n’ai plus qu’à me servir.', 'Avec ce coup tu perds du matériel sans rien obtenir en échange.', 'J’espère pour toi que c’était un clic raté.'],
}

const quiet = ['best', 'excellent', 'good']
const lower = (s: string) => s[0].toLowerCase() + s.slice(1)

export const OPENING_LINE = 'La partie commence, c’est à toi de jouer.'

/** One line about the move at `ply` (0-based), or null when there is nothing worth saying. */
export function comment(move: Move, review: Review, byPlayer: boolean, ply: number): string | null {
  if (move.san.endsWith('#')) return byPlayer ? 'Échec et mat, bien joué, je n’y croyais pas.' : 'Échec et mat, je n’ai même pas eu besoin de forcer.'
  if (!byPlayer) {
    if (move.captured === 'q') return 'Je viens de prendre ta dame, la suite va être difficile pour toi.'
    if (review.rating === 'blunder') return 'Je viens de laisser une pièce en prise, c’est le moment de la prendre.'
    return null
  }
  if (review.opening) return `On reconnaît ${lower(review.opening)} : tu suis la théorie pour l’instant.`
  if (move.isEnPassant()) return 'La prise en passant est bien dans les règles, je viens de vérifier.'
  if (move.promotion) return move.promotion === 'q' ? 'Ton pion est allé au bout et te rend une dame.' : 'Tu promeus en autre chose qu’une dame, j’espère que c’est voulu.'
  if ((move.isKingsideCastle() || move.isQueensideCastle()) && ply >= 30) return `Roquer au ${Math.floor(ply / 2) + 1}ᵉ coup, c’est tard, mais ton roi est enfin à l’abri.`
  // Good moves only get a remark now and then, or the feed never stops.
  if (quiet.includes(review.rating) && ply % 6 !== 0) return null
  const lines = mine[review.rating]
  return lines.length ? lines[ply % lines.length] : null
}

/** `own` is the player's rating, null for a guest. */
export function verdict(result: 'win' | 'loss' | 'draw', elo: number | null, own: number | null) {
  if (elo === null) return 'Il n’y a pas assez de coups pour estimer un niveau.'
  if (own === null) return result === 'win' ? 'Tu gagnes, crée un compte pour jouer des parties classées.' : 'Crée un compte pour comparer ce niveau à ton vrai classement.'
  const below = elo - own < -200
  if (result === 'win') return below ? `Tu gagnes, mais avec ${own} de classement tu joues mieux que ça d’habitude.` : `Victoire jouée à peu près à ton niveau, qui est de ${own}.`
  return below ? `Tu as ${own} de classement et cette partie est loin de ce niveau.` : `Cette partie correspond à peu près à ton classement de ${own}.`
}
