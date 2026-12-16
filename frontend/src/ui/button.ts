const variants = {
  primary: 'bg-accent text-ink font-bold hover:brightness-110',
  secondary: 'border border-line text-paper font-medium hover:bg-raised',
  ghost: 'text-mute font-medium hover:text-paper hover:bg-raised',
  danger: 'bg-danger text-ink font-bold hover:brightness-110',
}
const sizes = { md: 'h-9 px-3.5', lg: 'h-12 px-5 text-base' }

const base = 'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded transition disabled:opacity-40 disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0'

export const btn = (variant: keyof typeof variants = 'primary', size: keyof typeof sizes = 'md') => `${base} ${sizes[size]} ${variants[variant]}`
