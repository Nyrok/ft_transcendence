export const RATINGS = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'forced', 'inaccuracy', 'mistake', 'miss', 'blunder'] as const
export type Rating = (typeof RATINGS)[number]

export const BAD_RATINGS: Rating[] = ['blunder', 'miss', 'mistake', 'inaccuracy']

export const ratingLabel: Record<Rating, string> = {
  brilliant: 'Brillant',
  great: 'Très bon',
  best: 'Meilleur',
  excellent: 'Excellent',
  good: 'Bon',
  book: 'Théorique',
  forced: 'Forcé',
  inaccuracy: 'Imprécision',
  mistake: 'Erreur',
  miss: 'Occasion manquée',
  blunder: 'Gaffe',
}
