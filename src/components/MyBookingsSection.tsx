import { AlertCircle, CalendarClock, Clapperboard, LoaderCircle, MapPin, RotateCcw, Ticket, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { cancelBooking, getMyBookings } from '../lib/booking-api'
import type { PageResponse } from '../types/movie'
import type { BookingDetail, BookingStatus, PaymentMethod } from '../types/showtime'
import { Pagination } from './Pagination'

const PAGE_SIZE = 10

const currencyFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })

const STATUS_STYLES: Record<BookingStatus, { label: string; className: string }> = {
  CONFIRMED: { label: 'Đã thanh toán', className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  PENDING: { label: 'Chờ thanh toán', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-muted text-muted-foreground' },
  EXPIRED: { label: 'Hết hạn', className: 'bg-destructive/10 text-destructive' },
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  E_WALLET: 'Ví điện tử',
  CREDIT_CARD: 'Thẻ tín dụng',
  BANK_TRANSFER: 'Chuyển khoản',
}

// The expiry job runs every 30 s, so a PENDING booking can be past its deadline for a moment.
function displayStatus(booking: BookingDetail, now: number): BookingStatus {
  if (booking.status === 'PENDING' && new Date(booking.expiresAt).getTime() <= now) return 'EXPIRED'
  return booking.status
}

interface MyBookingsSectionProps {
  onShowToast: (message: string) => void
}

export function MyBookingsSection({ onShowToast }: MyBookingsSectionProps) {
  const { accessToken } = useAuth()
  const [page, setPage] = useState(0)
  const [bookings, setBookings] = useState<PageResponse<BookingDetail> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    getMyBookings(accessToken, page, PAGE_SIZE, controller.signal)
      .then((data) => {
        setBookings(data)
        setNow(Date.now())
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(requestError instanceof Error ? requestError.message : 'Không thể tải danh sách vé.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [accessToken, page, reloadKey])

  const handleCancel = async (bookingId: number) => {
    if (!accessToken || cancellingId) return
    setCancellingId(bookingId)
    try {
      await cancelBooking(accessToken, bookingId)
      onShowToast(`Đã hủy đơn #${bookingId}.`)
      setReloadKey((key) => key + 1)
    } catch (cancelError: unknown) {
      setError(cancelError instanceof Error ? cancelError.message : 'Không thể hủy đơn.')
    } finally {
      setCancellingId(null)
    }
  }

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    document.getElementById('tickets-section')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="tickets-section" className="py-12 sm:py-16" aria-labelledby="tickets-heading">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="surface-panel mb-8 rounded-3xl p-5 sm:p-6">
          <p className="section-kicker">Lịch sử đặt vé</p>
          <h2 id="tickets-heading" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Vé của tôi
          </h2>
          {bookings && (
            <p className="mt-1.5 text-sm text-muted-foreground">{bookings.totalElements} đơn đặt vé</p>
          )}
        </div>

        {error && (
          <div role="alert" className="mb-6 flex items-start justify-between gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span className="flex items-start gap-2.5">
              <AlertCircle aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
              {error}
            </span>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
              <RotateCcw aria-hidden="true" size={14} /> Thử lại
            </button>
          </div>
        )}

        {isLoading && !bookings ? (
          <div className="flex min-h-60 flex-col items-center justify-center" aria-live="polite" aria-busy="true">
            <LoaderCircle aria-hidden="true" className="animate-spin text-primary" size={36} />
            <p className="mt-4 text-sm font-semibold text-muted-foreground">Đang tải vé của bạn…</p>
          </div>
        ) : bookings && bookings.content.length === 0 ? (
          <div className="surface-panel rounded-3xl px-5 py-14 text-center">
            <Ticket aria-hidden="true" className="mx-auto text-muted-foreground" size={40} />
            <h3 className="mt-3 text-lg font-bold">Bạn chưa đặt vé nào</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">Chọn một bộ phim và suất chiếu để đặt vé đầu tiên.</p>
          </div>
        ) : (
          <ul className={`flex flex-col gap-4 transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
            {bookings?.content.map((booking) => {
              const status = displayStatus(booking, now)
              const style = STATUS_STYLES[status]
              return (
                <li key={booking.bookingId} className="surface-panel flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:p-5">
                  <div className="hidden h-32 w-22 shrink-0 overflow-hidden rounded-2xl bg-muted sm:block">
                    {booking.moviePosterUrl ? (
                      <img src={booking.moviePosterUrl} alt="" className="size-full object-cover" loading="lazy" />
                    ) : (
                      <div className="grid size-full place-items-center text-muted-foreground">
                        <Clapperboard aria-hidden="true" size={26} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold tracking-tight">{booking.movieTitle}</h3>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${style.className}`}>{style.label}</span>
                      <span className="text-xs text-muted-foreground">#{booking.bookingId}</span>
                    </div>

                    <div className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <MapPin aria-hidden="true" size={15} className="shrink-0 text-primary" />
                        <strong className="font-semibold text-foreground">{booking.cinemaName}</strong> · {booking.roomName}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <CalendarClock aria-hidden="true" size={15} className="shrink-0 text-primary" />
                        {dateTimeFormatter.format(new Date(booking.startTime))}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {booking.seats.map((seat) => (
                        <span key={seat.seatId} className="rounded-lg border border-primary/30 bg-card px-2 py-0.5 text-xs font-bold text-primary">
                          {seat.rowLabel}{seat.seatNumber}
                        </span>
                      ))}
                    </div>

                    {status === 'CONFIRMED' && booking.paidAt && (
                      <p className="mt-2.5 text-xs text-muted-foreground">
                        Thanh toán lúc {dateTimeFormatter.format(new Date(booking.paidAt))}
                        {booking.paymentMethod && ` · ${PAYMENT_LABELS[booking.paymentMethod]}`}
                      </p>
                    )}
                    {status === 'PENDING' && (
                      <p className="mt-2.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        Ghế được giữ đến {timeFormatter.format(new Date(booking.expiresAt))}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3 sm:flex-col sm:items-end sm:justify-between sm:border-0 sm:pt-0">
                    <p className="text-xl font-extrabold text-primary">{currencyFormatter.format(Number(booking.totalAmount))}</p>
                    {status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={cancellingId !== null}
                        onClick={() => handleCancel(booking.bookingId)}
                        className="btn-secondary px-4 py-2 text-xs font-bold"
                      >
                        {cancellingId === booking.bookingId ? (
                          <LoaderCircle aria-hidden="true" size={14} className="animate-spin" />
                        ) : (
                          <X aria-hidden="true" size={14} />
                        )}
                        Hủy đơn
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {bookings && (
          <Pagination page={bookings.page} totalPages={bookings.totalPages} onPageChange={handlePageChange} />
        )}
      </div>
    </section>
  )
}
