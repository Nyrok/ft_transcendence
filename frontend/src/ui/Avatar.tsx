const sizes = { sm: 'size-7', md: 'size-9', xl: 'size-14', lg: 'size-20' }
const DEFAULT_AVATARS = 20

// A player without a picture always gets the same default character.
function defaultAvatar(name: string) {
  let hash = 0
  for (const char of name.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return `/avatars/${(hash % DEFAULT_AVATARS) + 1}.svg`
}

export function Avatar({ name, src, size = 'md' }: { name: string; src?: string | null; size?: keyof typeof sizes }) {
  return <img src={src ?? defaultAvatar(name)} alt="" aria-hidden className={`shrink-0 rounded-full bg-raised object-cover ${sizes[size]}`} />
}
