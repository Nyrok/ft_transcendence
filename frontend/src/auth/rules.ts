// Same rules as backend/src/auth/rules.ts.
export const rules = {
  pseudo: (v: string) => (/^[A-Za-z0-9_]{3,20}$/.test(v) ? '' : '3 à 20 caractères : lettres, chiffres ou _'),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Adresse email invalide'),
  password: (v: string) => (v.length >= 8 && /\d/.test(v) ? '' : '8 caractères minimum, dont 1 chiffre'),
}
