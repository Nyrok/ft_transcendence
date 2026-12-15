const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')

export const clockText = (seconds: number) => `${pad(seconds / 60)}:${pad(seconds % 60)}`
