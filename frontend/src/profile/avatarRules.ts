// Same limits as backend/src/users/avatarFiles.ts.
const MAX_BYTES = 2 * 1024 * 1024
export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export function avatarError(file: File) {
  if (!AVATAR_TYPES.includes(file.type)) return 'Format accepté : PNG, JPEG ou WebP'
  if (file.size > MAX_BYTES) return 'Image trop lourde : 2 Mo maximum'
  return ''
}
