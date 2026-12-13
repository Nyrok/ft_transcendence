import { api, type User } from '../lib/auth'

/** Same limits as backend/src/profile.ts. */
export const AVATAR_MAX = 2 * 1024 * 1024
export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export function avatarError(file: File) {
  if (!AVATAR_TYPES.includes(file.type)) return 'Format accepté : PNG, JPEG ou WebP'
  if (file.size > AVATAR_MAX) return 'Image trop lourde : 2 Mo maximum'
  return ''
}

export const updateProfile = (pseudo: string, email: string) => api<User>('/api/profile', { pseudo, email })

export const changePassword = (current: string, password: string) => api<User>('/api/profile/password', { current, password })

export const removeAvatar = () => api<User>('/api/avatar/remove', {})

/** Sends the image bytes as they are: the backend checks the real format. */
export async function uploadAvatar(file: File): Promise<User> {
  const res = await fetch('/api/avatar', { method: 'POST', headers: { 'Content-Type': file.type }, body: file })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? 'Serveur injoignable, réessayez.')
  return data
}
