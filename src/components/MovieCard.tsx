import { Heart, Pencil, Ticket, Trash2 } from 'lucide-react'
import type { Movie } from '../types/movie'
import { PosterThumb } from './PosterThumb'

export interface MovieCardActions {
  isAdmin: boolean
  liked: Set<number>
  onToggleLike: (movieId: number) => void
  onViewDetails: (movie: Movie) => void
  onBook: (movie: Movie) => void
  onEdit: (movie: Movie) => void
  onDelete: (movie: Movie) => void
}

export function MovieCard({ movie, actions }: { movie: Movie; actions: MovieCardActions }) {
  const { isAdmin, liked, onToggleLike, onViewDetails, onBook, onEdit, onDelete } = actions
  const isLiked = liked.has(movie.id)
  const year = new Date(`${movie.releaseDate}T00:00:00`).getFullYear()

  return (
    <article className="flex flex-col">
      <button
        type="button"
        onClick={() => onViewDetails(movie)}
        aria-label={`Xem chi tiết ${movie.title}`}
        className="relative aspect-[2/3] overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <PosterThumb movie={movie} variant="poster" className="size-full" />
        {movie.status !== 'ACTIVE' && (
          <span className="absolute left-2 top-2 rounded-md bg-foreground/75 px-1.5 py-0.5 text-[0.7rem] font-semibold text-white">Đang ẩn</span>
        )}
      </button>

      <div className="mt-2.5 flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold" title={movie.title}>
            <button type="button" onClick={() => onViewDetails(movie)} className="hover:text-muted-foreground focus-visible:underline focus-visible:outline-none">
              {movie.title}
            </button>
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{movie.durationMinutes} phút, {year}</p>
        </div>
        <button
          type="button"
          onClick={() => onToggleLike(movie.id)}
          aria-pressed={isLiked}
          aria-label={isLiked ? `Bỏ thích ${movie.title}` : `Thích ${movie.title}`}
          className="-mr-1.5 -mt-1 grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart aria-hidden="true" size={19} strokeWidth={1.9} fill={isLiked ? 'currentColor' : 'none'} className={isLiked ? 'text-accent' : ''} />
        </button>
      </div>

      <div className="mt-2 flex gap-1">
        <button type="button" onClick={() => onBook(movie)} className="btn-secondary min-h-9 flex-1 px-3 text-[0.8125rem]">
          <Ticket aria-hidden="true" size={15} /> Đặt vé
        </button>
        {isAdmin && (
          <>
            <button type="button" onClick={() => onEdit(movie)} aria-label={`Sửa ${movie.title}`} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Pencil aria-hidden="true" size={16} />
            </button>
            <button type="button" onClick={() => onDelete(movie)} aria-label={`Xóa ${movie.title}`} className="grid size-9 shrink-0 place-items-center rounded-lg text-destructive hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Trash2 aria-hidden="true" size={16} />
            </button>
          </>
        )}
      </div>
    </article>
  )
}

export function MovieCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skeleton aspect-[2/3] rounded-lg" />
      <div className="skeleton mt-3 h-3.5 w-4/5 rounded" />
      <div className="skeleton mt-2 h-3 w-1/2 rounded" />
      <div className="skeleton mt-3 h-9 rounded-lg" />
    </div>
  )
}
