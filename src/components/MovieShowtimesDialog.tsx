import { AlertCircle, Building2, CalendarDays, Clock3, LoaderCircle, MapPin, RotateCcw, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getMovieShowtimes } from '../lib/showtime-api'
import type { Movie } from '../types/movie'
import type { ShowtimeView } from '../types/showtime'

const weekdayFormatter = new Intl.DateTimeFormat('vi-VN', { weekday: 'short' })
const dateFormatter = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' })
const fullDateFormatter = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

interface MovieShowtimesDialogProps {
  open: boolean
  movie: Movie | null
  onClose: () => void
  onSelectShowtime?: (showtime: ShowtimeView) => void
}

interface CinemaSchedule {
  cinemaId: number
  cinemaName: string
  cinemaAddress: string
  showtimes: ShowtimeView[]
}

function localDateKey(value: string) {
  const date = new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dateFromKey(key: string) {
  return new Date(`${key}T12:00:00`)
}

export function MovieShowtimesDialog({ open, movie, onClose, onSelectShowtime }: MovieShowtimesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [showtimes, setShowtimes] = useState<ShowtimeView[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!open || !movie) return

    const controller = new AbortController()
    const from = new Date()
    const to = new Date(from)
    to.setDate(to.getDate() + 8)
    to.setHours(0, 0, 0, 0)

    setIsLoading(true)
    setError(null)
    setShowtimes([])
    setSelectedDate('')

    getMovieShowtimes(movie.id, from, to, controller.signal)
      .then((data) => {
        setShowtimes(data)
        setSelectedDate(data[0] ? localDateKey(data[0].startTime) : '')
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(requestError instanceof Error ? requestError.message : 'Không thể tải lịch chiếu.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [movie, open, retryKey])

  const dates = useMemo(
    () => [...new Set(showtimes.map((showtime) => localDateKey(showtime.startTime)))].sort(),
    [showtimes],
  )

  const cinemaSchedules = useMemo(() => {
    const grouped = new Map<number, CinemaSchedule>()
    showtimes
      .filter((showtime) => localDateKey(showtime.startTime) === selectedDate)
      .forEach((showtime) => {
        const schedule = grouped.get(showtime.cinemaId)
        if (schedule) {
          schedule.showtimes.push(showtime)
        } else {
          grouped.set(showtime.cinemaId, {
            cinemaId: showtime.cinemaId,
            cinemaName: showtime.cinemaName,
            cinemaAddress: showtime.cinemaAddress,
            showtimes: [showtime],
          })
        }
      })
    return [...grouped.values()]
  }, [selectedDate, showtimes])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="showtimes-dialog-title"
      className="login-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={() => {
        if (open) onClose()
      }}
    >
      <div className="relative p-5 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Đóng lịch chiếu"
        >
          <X aria-hidden="true" size={20} />
        </button>

        <div className="pr-12">
          <p className="section-kicker inline-flex items-center gap-2">
            <CalendarDays aria-hidden="true" size={16} /> Lịch chiếu 7 ngày tới
          </p>
          <h2 id="showtimes-dialog-title" className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {movie?.title ?? 'Lịch chiếu phim'}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">Chọn ngày để xem khung giờ theo từng rạp.</p>
        </div>

        {isLoading ? (
          <div className="flex min-h-64 flex-col items-center justify-center" aria-live="polite" aria-busy="true">
            <LoaderCircle aria-hidden="true" className="animate-spin text-primary" size={34} />
            <p className="mt-4 text-sm font-semibold text-muted-foreground">Đang tải lịch chiếu…</p>
          </div>
        ) : error ? (
          <div role="alert" className="mt-7 rounded-2xl border border-destructive/25 bg-destructive/5 px-5 py-8 text-center">
            <AlertCircle aria-hidden="true" className="mx-auto text-destructive" size={32} />
            <h3 className="mt-3 font-bold">Chưa thể tải lịch chiếu</h3>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn-primary mt-5">
              <RotateCcw aria-hidden="true" size={16} /> Thử lại
            </button>
          </div>
        ) : dates.length === 0 ? (
          <div className="mt-7 rounded-2xl border border-dashed border-border bg-muted/20 px-5 py-10 text-center">
            <CalendarDays aria-hidden="true" className="mx-auto text-primary/60" size={38} />
            <h3 className="mt-4 font-bold">Chưa có lịch chiếu trong 7 ngày tới</h3>
            <p className="mt-2 text-sm text-muted-foreground">Vui lòng quay lại sau để xem lịch mới nhất.</p>
          </div>
        ) : (
          <div className="mt-7">
            <div role="tablist" aria-label="Chọn ngày chiếu" className="flex gap-2 overflow-x-auto pb-2">
              {dates.map((dateKey) => {
                const date = dateFromKey(dateKey)
                const selected = selectedDate === dateKey
                return (
                  <button
                    key={dateKey}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="cinema-schedules"
                    onClick={() => setSelectedDate(dateKey)}
                    className={`min-h-16 min-w-24 shrink-0 rounded-2xl border px-4 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected
                        ? 'border-primary bg-primary text-on-primary shadow-md'
                        : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5'
                    }`}
                  >
                    <span className="block text-xs font-semibold capitalize opacity-80">{weekdayFormatter.format(date)}</span>
                    <span className="mt-1 block text-sm font-extrabold">{dateFormatter.format(date)}</span>
                  </button>
                )
              })}
            </div>

            <div id="cinema-schedules" role="tabpanel" className="mt-5 space-y-4">
              <h3 className="text-sm font-bold capitalize text-muted-foreground">
                {selectedDate && fullDateFormatter.format(dateFromKey(selectedDate))}
              </h3>
              {cinemaSchedules.map((cinema) => (
                <section key={cinema.cinemaId} className="rounded-2xl border border-border bg-muted/20 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Building2 aria-hidden="true" size={20} />
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-bold text-foreground">{cinema.cinemaName}</h4>
                      <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
                        <MapPin aria-hidden="true" className="mt-0.5 shrink-0" size={14} />
                        <span>{cinema.cinemaAddress}</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {cinema.showtimes.map((showtime) => (
                      <button
                        key={showtime.id}
                        type="button"
                        onClick={() => onSelectShowtime?.(showtime)}
                        className="group min-w-28 cursor-pointer rounded-xl border border-primary/20 bg-card px-3.5 py-2.5 text-left shadow-sm transition-all hover:scale-105 hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95"
                      >
                        <span className="flex items-center gap-1.5 text-base font-extrabold text-primary group-hover:underline">
                          <Clock3 aria-hidden="true" size={16} />
                          {timeFormatter.format(new Date(showtime.startTime))}
                        </span>
                        <span className="mt-1 block text-[11px] font-medium text-muted-foreground">{showtime.roomName}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
