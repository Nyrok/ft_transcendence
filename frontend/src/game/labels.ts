export const resultLabel = { win: 'Victoire', loss: 'Défaite', draw: 'Nulle' } as const

export const reasonLabel: Record<string, string> = {
  checkmate: 'Échec et mat',
  stalemate: 'Pat',
  repetition: 'Triple répétition',
  material: 'Matériel insuffisant',
  fifty: 'Règle des 50 coups',
  resign: 'Abandon',
  agreement: 'Nulle acceptée',
  time: 'Temps écoulé',
  laser: 'Laserisé',
}
