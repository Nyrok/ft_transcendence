// Mirrors the @theme block of index.css.
export const colors = [
  { token: 'ink', value: '#151515', use: 'Fond de page' },
  { token: 'panel', value: '#1c1c1c', use: 'Panneaux, champs' },
  { token: 'raised', value: '#262626', use: 'Survol, ligne sélectionnée' },
  { token: 'line', value: '#2a2a2a', use: 'Filets' },
  { token: 'mute', value: '#8b8882', use: 'Texte secondaire' },
  { token: 'paper', value: '#eceae6', use: 'Texte' },
  { token: 'accent', value: '#e2b23c', use: 'Action principale, élément actif' },
  { token: 'ok', value: '#7fc4a0', use: 'Succès' },
  { token: 'danger', value: '#f0767a', use: 'Erreur' },
  { token: 'sq-light', value: '#d9d4c7', use: 'Case claire' },
  { token: 'sq-dark', value: '#6c7783', use: 'Case sombre' },
]

export const typeScale = [
  { name: 'Titre de page', className: 'text-3xl font-extrabold leading-none tracking-tight' },
  { name: 'Titre de section', className: 'text-lg font-extrabold tracking-tight' },
  { name: 'Intertitre', className: 'font-semibold' },
  { name: 'Texte', className: '' },
  { name: 'Texte secondaire', className: 'text-xs text-mute' },
]
