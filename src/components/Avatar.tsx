const sizes = {
  sm: 'size-6 text-[0.7rem]',
  md: 'size-11 text-base',
  lg: 'size-20 text-3xl sm:size-36 sm:text-6xl',
} as const

export function Avatar({ email, size = 'sm' }: { email: string; size?: keyof typeof sizes }) {
  const initial = email.trim().charAt(0).toUpperCase() || '?'
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-muted font-display font-extrabold text-foreground ${sizes[size]}`}>
      {initial}
    </span>
  )
}

export function handleOf(email: string) {
  return email.split('@')[0]
}
