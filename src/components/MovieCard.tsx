import { CalendarDays, Clock3, Eye, Film, Pencil, Ticket, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Movie } from '../types/movie'

const dateFormatter = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

interface MovieCardProps {
  movie: Movie
  isAdmin?: boolean
  onViewDetails?: (movie: Movie) => void
  onBook?: (movie: Movie) => void
  onEdit?: (movie: Movie) => void
  onDelete?: (movie: Movie) => void
}

export function MovieCard({ movie, isAdmin, onViewDetails, onBook, onEdit, onDelete }: MovieCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const releaseDate = new Date(`${movie.releaseDate}T00:00:00`)

  return (
    <article
      onClick={() => onViewDetails?.(movie)}
      className={`movie-card group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-border/90 bg-card shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-primary/45 hover:shadow-xl hover:shadow-primary/12 ${
        onViewDetails ? 'cursor-pointer' : ''
      }`}
    >
      <div>
        <div className="relative aspect-[2/3] overflow-hidden bg-muted">
          {movie.posterUrl && !imageFailed ? (
            <img
              src={movie.posterUrl}
              alt={`Poster phim ${movie.title}`}
              width="480"
              height="720"
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-400 motion-safe:group-hover:scale-[1.035]"
            />
          ) : (
            <div className="poster-placeholder grid h-full w-full place-items-center">
              <Film aria-hidden="true" className="text-primary/70" size={44} strokeWidth={1.4} />
              <span className="sr-only">Chưa có poster cho phim {movie.title}</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-primary/60 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />

          {/* Status Badge */}
          {movie.status === 'ACTIVE' ? (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-sm backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" /> Đang chiếu
            </span>
          ) : (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-zinc-800/90 px-2.5 py-1 text-xs font-bold text-zinc-300 shadow-sm backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-zinc-400" aria-hidden="true" /> Ẩn
            </span>
          )}

          {/* Quick view overlay button */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <span className="inline-flex items-center gap-2 rounded-2xl bg-card/90 px-4 py-2.5 text-xs font-bold text-primary shadow-xl backdrop-blur-md ring-1 ring-primary/20 transition-transform group-hover:scale-105">
              <Eye size={16} /> Xem chi tiết
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <h3 className="line-clamp-2 min-h-[3.25rem] text-lg font-bold leading-snug text-card-foreground group-hover:text-primary transition-colors">
            {movie.title}
          </h3>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 aria-hidden="true" size={15} />
              {movie.durationMinutes} phút
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden="true" size={15} />
              {dateFormatter.format(releaseDate)}
            </span>
          </div>
          <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
            {movie.description || 'Thông tin nội dung phim đang được cập nhật.'}
          </p>
        </div>
      </div>

      {(onBook || isAdmin) && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-muted/30 px-3 py-2 text-xs sm:px-4"
          onClick={(e) => e.stopPropagation()}
        >
          {onBook && (
            <button
              type="button"
              onClick={() => onBook(movie)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 font-bold text-on-primary shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none"
            >
              <Ticket aria-hidden="true" size={16} /> Đặt vé
            </button>
          )}
          {isAdmin && <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit?.(movie)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Pencil aria-hidden="true" size={14} /> Sửa
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(movie)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 font-bold text-destructive transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 aria-hidden="true" size={14} /> Xóa
            </button>
          </div>}
        </div>
      )}
    </article>
  )
}
