import { CalendarClock, Clock3, Film, Info, LoaderCircle, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { browseMovies } from '../lib/api'
import { createAdminShowtime } from '../lib/showtime-api'
import type { Movie } from '../types/movie'
import type { Room } from '../types/cinema'
import type { Showtime } from '../types/showtime'

interface ShowtimeFormDialogProps {
  open: boolean
  room: Room | null
  cinemaName?: string
  onClose: () => void
  onSuccess: (showtime: Showtime, movie: Movie) => void
}

interface FieldErrors {
  movieId?: string
  startTime?: string
  endTime?: string
}

function toDateTimeLocal(date: Date): string {
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function initialStartTime(): string {
  const date = new Date()
  date.setMinutes(0, 0, 0)
  date.setHours(date.getHours() + 1)
  return toDateTimeLocal(date)
}

export function ShowtimeFormDialog({
  open,
  room,
  cinemaName,
  onClose,
  onSuccess,
}: ShowtimeFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const movieSelectRef = useRef<HTMLSelectElement>(null)
  const { accessToken } = useAuth()

  const [movies, setMovies] = useState<Movie[]>([])
  const [movieId, setMovieId] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [isLoadingMovies, setIsLoadingMovies] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const selectedMovie = useMemo(
    () => movies.find((movie) => movie.id === Number(movieId)) ?? null,
    [movieId, movies],
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      const initialStart = initialStartTime()
      setMovieId('')
      setStartTime(initialStart)
      setEndTime('')
      setError(null)
      setFieldErrors({})
      requestAnimationFrame(() => movieSelectRef.current?.focus())
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setIsLoadingMovies(true)

    async function loadMovies() {
      const allMovies: Movie[] = []
      let page = 0
      let totalPages = 1

      while (page < totalPages) {
        const result = await browseMovies({
          query: '',
          page,
          size: 24,
          sort: 'TITLE_ASC',
          signal: controller.signal,
        })
        allMovies.push(...result.content)
        totalPages = result.totalPages
        page += 1
      }

      setMovies(allMovies)
    }

    loadMovies()
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(requestError instanceof Error ? requestError.message : 'Không thể tải danh sách phim.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingMovies(false)
      })

    return () => controller.abort()
  }, [open])

  useEffect(() => {
    if (!selectedMovie || !startTime) return
    const start = new Date(startTime)
    if (Number.isNaN(start.getTime())) return
    setEndTime(toDateTimeLocal(new Date(start.getTime() + selectedMovie.durationMinutes * 60_000)))
    setFieldErrors((current) => ({ ...current, endTime: undefined }))
  }, [selectedMovie, startTime])

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  const validate = (): boolean => {
    const nextErrors: FieldErrors = {}
    if (!movieId) nextErrors.movieId = 'Vui lòng chọn phim.'
    if (!startTime) nextErrors.startTime = 'Vui lòng chọn thời gian bắt đầu.'
    if (!endTime) nextErrors.endTime = 'Vui lòng chọn thời gian kết thúc.'

    if (startTime && endTime && new Date(startTime) >= new Date(endTime)) {
      nextErrors.endTime = 'Thời gian kết thúc phải sau thời gian bắt đầu.'
    }

    setFieldErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!room || !accessToken || !validate()) {
      if (!accessToken) setError('Vui lòng đăng nhập bằng tài khoản Admin.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const created = await createAdminShowtime(accessToken, {
        movieId: Number(movieId),
        roomId: room.id,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      })
      if (selectedMovie) onSuccess(created, selectedMovie)
      onClose()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tạo suất chiếu.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formattedSchedule = startTime && endTime
    ? `${new Date(startTime).toLocaleString('vi-VN')} – ${new Date(endTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
    : null

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="showtime-form-title"
      className="login-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl"
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
      onClose={() => {
        if (open) onClose()
      }}
    >
      <div className="relative overflow-hidden rounded-3xl">
        <div className="login-dialog-accent" aria-hidden="true" />
        <button
          type="button"
          onClick={handleClose}
          disabled={isSubmitting}
          className="absolute right-4 top-4 z-10 grid size-11 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Đóng cửa sổ tạo suất chiếu"
        >
          <X aria-hidden="true" size={20} />
        </button>

        <form onSubmit={handleSubmit} className="relative px-6 pb-7 pt-8 sm:px-8 sm:pb-8" noValidate>
          <div className="flex items-center gap-3 pr-12">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-on-primary shadow-lg shadow-primary/20">
              <CalendarClock aria-hidden="true" size={22} />
            </span>
            <div className="min-w-0">
              <h2 id="showtime-form-title" className="text-xl font-bold tracking-tight sm:text-2xl">Tạo suất chiếu</h2>
              <p className="truncate text-xs text-muted-foreground">
                {cinemaName ? `${cinemaName} · ` : ''}{room?.name ?? 'Phòng chiếu'}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-left">
            <div>
              <label htmlFor="showtime-movie" className="mb-1.5 block text-sm font-semibold">
                Phim <span className="text-destructive">*</span>
              </label>
              <div className="input-shell">
                {isLoadingMovies
                  ? <LoaderCircle aria-hidden="true" size={18} className="shrink-0 animate-spin text-primary" />
                  : <Film aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />}
                <select
                  ref={movieSelectRef}
                  id="showtime-movie"
                  value={movieId}
                  onChange={(event) => {
                    setMovieId(event.target.value)
                    setFieldErrors((current) => ({ ...current, movieId: undefined }))
                  }}
                  disabled={isLoadingMovies || isSubmitting}
                  aria-invalid={Boolean(fieldErrors.movieId)}
                  aria-describedby={fieldErrors.movieId ? 'showtime-movie-error' : undefined}
                  className="min-h-11 min-w-0 flex-1 cursor-pointer bg-transparent py-2 text-sm outline-none disabled:cursor-not-allowed"
                >
                  <option value="">{isLoadingMovies ? 'Đang tải phim…' : 'Chọn phim'}</option>
                  {movies.map((movie) => (
                    <option key={movie.id} value={movie.id}>
                      {movie.title} · {movie.durationMinutes} phút
                    </option>
                  ))}
                </select>
              </div>
              {fieldErrors.movieId && <p id="showtime-movie-error" className="mt-1.5 text-xs font-medium text-destructive">{fieldErrors.movieId}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="showtime-start" className="mb-1.5 block text-sm font-semibold">
                  Bắt đầu <span className="text-destructive">*</span>
                </label>
                <div className="input-shell">
                  <Clock3 aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                  <input
                    id="showtime-start"
                    type="datetime-local"
                    value={startTime}
                    onChange={(event) => {
                      setStartTime(event.target.value)
                      setFieldErrors((current) => ({ ...current, startTime: undefined }))
                    }}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.startTime)}
                    aria-describedby={fieldErrors.startTime ? 'showtime-start-error' : undefined}
                    className="min-h-11 min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
                  />
                </div>
                {fieldErrors.startTime && <p id="showtime-start-error" className="mt-1.5 text-xs font-medium text-destructive">{fieldErrors.startTime}</p>}
              </div>

              <div>
                <label htmlFor="showtime-end" className="mb-1.5 block text-sm font-semibold">
                  Kết thúc <span className="text-destructive">*</span>
                </label>
                <div className="input-shell">
                  <Clock3 aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                  <input
                    id="showtime-end"
                    type="datetime-local"
                    value={endTime}
                    onChange={(event) => {
                      setEndTime(event.target.value)
                      setFieldErrors((current) => ({ ...current, endTime: undefined }))
                    }}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.endTime)}
                    aria-describedby={fieldErrors.endTime ? 'showtime-end-error' : 'showtime-end-help'}
                    className="min-h-11 min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
                  />
                </div>
                {fieldErrors.endTime
                  ? <p id="showtime-end-error" className="mt-1.5 text-xs font-medium text-destructive">{fieldErrors.endTime}</p>
                  : <p id="showtime-end-help" className="mt-1.5 text-xs text-muted-foreground">Tự tính theo thời lượng phim; bạn có thể chỉnh lại.</p>}
              </div>
            </div>

            {selectedMovie && formattedSchedule && (
              <div className="rounded-2xl border border-primary/20 bg-primary/8 p-4">
                <div className="flex items-start gap-3">
                  <Sparkles aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-primary" />
                  <div className="min-w-0 text-sm">
                    <p className="font-bold text-foreground">{selectedMovie.title}</p>
                    <p className="mt-1 text-muted-foreground">{formattedSchedule}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Thời lượng: {selectedMovie.durationMinutes} phút</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/25 bg-red-50 p-3 text-sm font-medium text-destructive">
              <Info aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
            <button type="button" onClick={handleClose} disabled={isSubmitting} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={isSubmitting || isLoadingMovies || movies.length === 0} className="btn-primary min-w-36">
              {isSubmitting ? (
                <><LoaderCircle aria-hidden="true" size={18} className="animate-spin" />Đang tạo…</>
              ) : (
                <><CalendarClock aria-hidden="true" size={18} />Tạo suất chiếu</>
              )}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
