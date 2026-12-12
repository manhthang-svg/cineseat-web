import { useState } from 'react'
import type { Movie } from '../types/movie'
import { GeneratedPoster, paletteOf } from './GeneratedPoster'

interface PosterThumbProps {
  movie: Movie
  className?: string
  variant?: 'initial' | 'poster'
}

export function PosterThumb({ movie, className = '', variant = 'initial' }: PosterThumbProps) {
  const [failed, setFailed] = useState(false)

  if (!movie.posterUrl || failed) {
    if (variant === 'poster') {
      return (
        <span className={`block ${className}`}>
          <GeneratedPoster movie={movie} size="md" />
        </span>
      )
    }
    const { bg, fg } = paletteOf(movie)
    return (
      <span className={`grid place-items-center font-display font-extrabold ${className}`} style={{ backgroundColor: bg, color: fg }}>
        <span aria-hidden="true" className="text-[0.95em]">{movie.title.trim().charAt(0).toUpperCase()}</span>
      </span>
    )
  }

  return (
    <img
      src={movie.posterUrl}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  )
}
