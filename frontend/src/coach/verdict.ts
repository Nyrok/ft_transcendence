// `own` is the player's rating, null for a guest.
export function verdict(result: 'win' | 'loss' | 'draw', elo: number | null, own: number | null) {
  if (elo === null) return 'Il n’y a pas assez de coups pour estimer un niveau.'
  if (own === null) return result === 'win' ? 'Tu gagnes, crée un compte pour jouer des parties classées.' : 'Crée un compte pour comparer ce niveau à ton vrai classement.'
  const below = elo - own < -200
  if (result === 'win') return below ? `Tu gagnes, mais avec ${own} de classement tu joues mieux que ça d’habitude.` : `Victoire jouée à peu près à ton niveau, qui est de ${own}.`
  return below ? `Tu as ${own} de classement et cette partie est loin de ce niveau.` : `Cette partie correspond à peu près à ton classement de ${own}.`
}
