import type { Movie } from '../types/movie'

const PALETTES = [
  { bg: '#1f1a3d', fg: '#ffb23f' },
  { bg: '#ff3d6e', fg: '#fff4e6' },
  { bg: '#0a6cff', fg: '#e8f1ff' },
  { bg: '#163d2a', fg: '#d9f99d' },
  { bg: '#3b0764', fg: '#f5d0fe' },
  { bg: '#7c2d12', fg: '#fed7aa' },
  { bg: '#0f172a', fg: '#7dd3fc' },
  { bg: '#fde047', fg: '#1c1917' },
] as const

export function paletteOf(movie: Pick<Movie, 'id'>) {
  return PALETTES[Math.abs(movie.id) % PALETTES.length]
}

const titleSizes = {
  lg: 'text-[2.4rem] sm:text-[2.75rem]',
  md: 'text-[0.95rem] sm:text-2xl',
} as const

export function GeneratedPoster({ movie, size = 'lg' }: { movie: Movie; size?: keyof typeof titleSizes }) {
  const { bg, fg } = paletteOf(movie)
  const year = new Date(`${movie.releaseDate}T00:00:00`).getFullYear()

  return (
    <div className="relative flex size-full flex-col justify-end overflow-hidden p-[8%] text-left" style={{ backgroundColor: bg, color: fg }} aria-hidden="true">
      <span
        className="absolute -right-[22%] -top-[12%] aspect-square w-[78%] rounded-full border-[14px] opacity-20"
        style={{ borderColor: fg }}
      />
      <span
        className="absolute -right-[2%] top-[14%] aspect-square w-[30%] rounded-full opacity-25"
        style={{ backgroundColor: fg }}
      />
      <p className={`relative text-balance font-display font-extrabold leading-[0.95] tracking-[-0.04em] ${titleSizes[size]}`}>
        {movie.title}
      </p>
      {size === 'lg' && (
        <p className="relative mt-4 text-sm font-semibold opacity-80">
          {movie.durationMinutes} phút, {year}
        </p>
      )}
    </div>
  )
}
