import {
  AlertCircle,
  CalendarDays,
  Clock3,
  Film,
  LoaderCircle,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getMovieById } from '../lib/api'
import type { Movie } from '../types/movie'

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

interface MovieDetailDialogProps {
  open: boolean
  movieId: number | null
  initialMovie?: Movie | null
  isAdmin?: boolean
  onClose: () => void
  onEdit?: (movie: Movie) => void
  onDelete?: (movie: Movie) => void
}

export function MovieDetailDialog({
  open,
  movieId,
  initialMovie,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
}: MovieDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [movie, setMovie] = useState<Movie | null>(initialMovie ?? null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageFailed, setImageFailed] = useState(false)

  // Reset image fail flag when movie changes
  useEffect(() => {
    setImageFailed(false)
  }, [movie?.posterUrl])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open || !movieId) {
      if (!open) {
        setMovie(null)
        setError(null)
      }
      return
    }

    // Use initialMovie if matching ID for instant rendering
    if (initialMovie && initialMovie.id === movieId) {
      setMovie(initialMovie)
    }

    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    getMovieById(movieId, controller.signal)
      .then((data) => {
        setMovie(data)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Không thể tải thông tin chi tiết phim.')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [open, movieId, initialMovie])

  const handleRetry = () => {
    if (!movieId) return
    setIsLoading(true)
    setError(null)
    getMovieById(movieId)
      .then(setMovie)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Không thể tải thông tin chi tiết phim.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  const releaseDate = movie?.releaseDate
    ? new Date(`${movie.releaseDate}T00:00:00`)
    : null

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="movie-detail-title"
      className="login-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={() => {
        if (open) onClose()
      }}
    >
      <div className="relative overflow-hidden rounded-3xl">
        {/* Top Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 grid size-10 cursor-pointer place-items-center rounded-full bg-card/80 text-foreground shadow-md backdrop-blur-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Đóng cửa sổ chi tiết phim"
        >
          <X aria-hidden="true" size={18} />
        </button>

        {isLoading && !movie ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <LoaderCircle aria-hidden="true" size={36} className="animate-spin text-primary" />
            <p className="mt-4 text-sm font-semibold text-muted-foreground">Đang tải thông tin chi tiết phim…</p>
          </div>
        ) : error && !movie ? (
          <div className="p-8 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-destructive/15 text-destructive">
              <AlertCircle size={28} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-foreground">Không thể tải thông tin phim</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
            <div className="mt-6 flex justify-center gap-3">
              <button type="button" onClick={onClose} className="btn-secondary">
                Đóng
              </button>
              <button type="button" onClick={handleRetry} className="btn-primary">
                <RotateCcw size={16} /> Thử lại
              </button>
            </div>
          </div>
        ) : movie ? (
          <div>
            {/* Header backdrop */}
            <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-muted">
              {movie.posterUrl && !imageFailed ? (
                <img
                  src={movie.posterUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover blur-md scale-110 opacity-40 brightness-75"
                />
              ) : (
                <div className="h-full w-full bg-linear-to-br from-primary/30 via-secondary/20 to-card" />
              )}
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-card via-card/50 to-transparent" />
            </div>

            {/* Main Content Info */}
            <div className="relative -mt-24 sm:-mt-28 px-6 pb-7 sm:px-8 sm:pb-8">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                {/* Poster Artwork */}
                <div className="relative shrink-0 mx-auto sm:mx-0 aspect-[2/3] w-36 sm:w-44 overflow-hidden rounded-2xl border-4 border-card bg-muted shadow-2xl ring-1 ring-border/80">
                  {movie.posterUrl && !imageFailed ? (
                    <img
                      src={movie.posterUrl}
                      alt={`Poster phim ${movie.title}`}
                      className="h-full w-full object-cover"
                      onError={() => setImageFailed(true)}
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-card">
                      <Film aria-hidden="true" className="text-primary/70" size={40} />
                      <span className="sr-only">Chưa có poster</span>
                    </div>
                  )}
                </div>

                {/* Primary Meta */}
                <div className="flex-1 text-center sm:text-left pt-2 sm:pt-4">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    {movie.status === 'ACTIVE' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                        Đang chiếu
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 text-xs font-bold text-zinc-600">
                        <span className="size-1.5 rounded-full bg-zinc-400" aria-hidden="true" />
                        Tạm ẩn
                      </span>
                    )}

                    {isAdmin && (
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground font-semibold">
                        ID: #{movie.id}
                      </span>
                    )}
                  </div>

                  <h2
                    id="movie-detail-title"
                    className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl leading-tight"
                  >
                    {movie.title}
                  </h2>

                  {/* Pills / Badges */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-sm font-semibold text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-1.5">
                      <Clock3 aria-hidden="true" size={16} className="text-primary" />
                      <span>{movie.durationMinutes} phút</span>
                    </span>

                    {releaseDate && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-1.5">
                        <CalendarDays aria-hidden="true" size={16} className="text-primary" />
                        <span>Khởi chiếu: {dateFormatter.format(releaseDate)}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Storyline / Synopsis */}
              <div className="mt-6 rounded-2xl border border-border bg-muted/20 p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  <Sparkles size={16} className="text-accent" />
                  Nội dung phim
                </h3>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-foreground whitespace-pre-line">
                  {movie.description || 'Chưa có thông tin mô tả chi tiết cho bộ phim này.'}
                </p>
              </div>

              {/* Dialog Footer Actions */}
              <div className="mt-6 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
                {isAdmin ? (
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onEdit?.(movie)
                      }}
                      className="btn-secondary flex-1 sm:flex-initial text-xs min-h-10"
                    >
                      <Pencil size={15} /> Sửa phim
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onDelete?.(movie)
                      }}
                      className="inline-flex min-h-10 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-destructive/25 px-3 py-2 text-xs font-bold text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 size={15} /> Xóa phim
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground hidden sm:block">
                    CineVault · Trải nghiệm điện ảnh đỉnh cao
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="btn-primary w-full sm:w-auto min-w-28 text-xs min-h-10"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </dialog>
  )
}
