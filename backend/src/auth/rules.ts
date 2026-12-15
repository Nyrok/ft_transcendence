import { badRequest } from '../http/errors.ts'

// Same rules as frontend/src/auth/rules.ts.
const valid = {
  pseudo: (v: string) => /^[A-Za-z0-9_]{3,20}$/.test(v),
  email: (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
  password: (v: string) => v.length >= 8 && v.length <= 128 && /\d/.test(v),
}

const messages = {
  pseudo: 'Pseudo : 3 à 20 caractères, lettres, chiffres ou _',
  email: 'Adresse email invalide',
  password: 'Mot de passe : 8 caractères minimum, dont 1 chiffre',
}

export function check(fields: Partial<Record<keyof typeof valid, string>>) {
  for (const [name, value] of Object.entries(fields) as [keyof typeof valid, string][]) if (!valid[name](value)) throw badRequest(messages[name])
}
