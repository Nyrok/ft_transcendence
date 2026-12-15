const FRENCH: Record<string, string> = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' }

export const frenchSan = (san: string) => san.replace(/[NBRQK]/g, (letter) => FRENCH[letter])

export const moveNumber = (ply: number, san: string) => `${Math.floor(ply / 2) + 1}.${ply % 2 ? '..' : ''} ${frenchSan(san)}`
