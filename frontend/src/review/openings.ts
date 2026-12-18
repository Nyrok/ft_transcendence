const OPENINGS: [name: string, moves: string][] = [
  ['Une Italienne', 'e4 e5 Nf3 Nc6 Bc4 Bc5'],
  ['Une défense des deux cavaliers', 'e4 e5 Nf3 Nc6 Bc4 Nf6'],
  ['Une Espagnole', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7'],
  ['Une Écossaise', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4'],
  ['Une Petrov', 'e4 e5 Nf3 Nf6'],
  ['Une Sicilienne', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3'],
  ['Une Sicilienne', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4'],
  ['Une Française', 'e4 e6 d4 d5 Nc3 Nf6'],
  ['Une Caro-Kann', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4'],
  ['Une Scandinave', 'e4 d5 exd5 Qxd5 Nc3 Qa5'],
  ['Un gambit dame refusé', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7'],
  ['Une Slave', 'd4 d5 c4 c6 Nf3 Nf6 Nc3'],
  ['Une Est-indienne', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6'],
  ['Un système de Londres', 'd4 d5 Bf4 Nf6 e3 e6 Nf3'],
  ['Une Anglaise', 'c4 e5 Nc3 Nf6 Nf3 Nc6'],
]

// `name` is only given on the last move of the line.
export function bookMove(line: string) {
  const opening = OPENINGS.find(([, moves]) => moves.startsWith(line))
  return opening && { name: opening[1] === line ? opening[0] : undefined }
}

// The moves that keep the game inside a known opening.
export function bookReplies(played: string[]) {
  const line = played.join(' ')
  const next = OPENINGS.filter(([, moves]) => moves.startsWith(line) && moves.length > line.length).map(([, moves]) => moves.split(' ')[played.length])
  return [...new Set(next)]
}
