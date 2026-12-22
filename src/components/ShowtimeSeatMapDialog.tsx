import {
  AlertCircle,
  Check,
  CircleCheck,
  Clock,
  Heart,
  LoaderCircle,
  Lock,
  MapPin,
  RotateCcw,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { BookingError, cancelBooking, createBooking, createVnpayPayment, payBooking } from '../lib/booking-api'
import { getShowtimeSeatMap } from '../lib/showtime-api'
import type { Booking, PaymentMethod, ShowtimeSeat, ShowtimeSeatMap } from '../types/showtime'

interface ShowtimeSeatMapDialogProps {
  open: boolean
  showtimeId: number | null
  onClose: () => void
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'VNPAY', label: 'VNPay (sandbox)' },
  { value: 'E_WALLET', label: 'Ví điện tử (giả lập)' },
  { value: 'CREDIT_CARD', label: 'Thẻ tín dụng (giả lập)' },
  { value: 'BANK_TRANSFER', label: 'Chuyển khoản (giả lập)' },
]

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const currencyFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
})

const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export function ShowtimeSeatMapDialog({
  open,
  showtimeId,
  onClose,
}: ShowtimeSeatMapDialogProps) {
  const { accessToken } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [seatMap, setSeatMap] = useState<ShowtimeSeatMap | null>(null)
  // Keyed by ShowtimeSeat.id (unique per showtime seat) for the UI only.
  // The hold API receives ShowtimeSeat.seatId instead.
  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<number>>(new Set())
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  // Pending booking that holds this user's seats (null = still choosing seats).
  const [hold, setHold] = useState<Booking | null>(null)
  const [isHolding, setIsHolding] = useState(false)
  const [isReleasing, setIsReleasing] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('VNPAY')
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [isPaying, setIsPaying] = useState(false)

  const isPaid = hold?.status === 'CONFIRMED'
  const isPending = hold?.status === 'PENDING'

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!open || !showtimeId) return

    const controller = new AbortController()
    setIsLoading(true)
    setError(null)
    setSeatMap(null)
    setSelectedSeatIds(new Set())
    setHold(null)
    setActionError(null)

    getShowtimeSeatMap(showtimeId, controller.signal)
      .then((data) => {
        setSeatMap(data)
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(requestError instanceof Error ? requestError.message : 'Không thể tải sơ đồ ghế.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [open, showtimeId, retryKey])

  // Reload seat statuses without the full-screen loader (after hold / release / expiry).
  const refreshSeatMap = useCallback(async () => {
    if (!showtimeId) return
    try {
      setSeatMap(await getShowtimeSeatMap(showtimeId))
    } catch {
      // Keep the current map; the next action or reopen will try again.
    }
  }, [showtimeId])

  // Tick every second while holding, for the countdown.
  useEffect(() => {
    if (!isPending) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [isPending])

  const remainingMs = hold ? new Date(hold.expiresAt).getTime() - now : 0

  // The server frees the seats by itself when the hold expires; mirror that in the UI.
  useEffect(() => {
    if (!isPending || remainingMs > 0) return
    setHold(null)
    setSelectedSeatIds(new Set())
    setActionError('Đã hết thời gian giữ ghế. Vui lòng chọn lại.')
    void refreshSeatMap()
  }, [isPending, remainingMs, refreshSeatMap])

  // Seats of the current hold, matched by seatId (what the hold API returns).
  const heldSeatIds = useMemo(() => new Set(hold?.seatIds ?? []), [hold])

  // Group seats by rowLabel
  const seatRows = useMemo(() => {
    if (!seatMap?.seats) return []
    const rowMap = new Map<string, ShowtimeSeat[]>()

    seatMap.seats.forEach((seat) => {
      const row = rowMap.get(seat.rowLabel) ?? []
      row.push(seat)
      rowMap.set(seat.rowLabel, row)
    })

    return Array.from(rowMap.entries()).map(([rowLabel, seats]) => ({
      rowLabel,
      seats: seats.sort((a, b) => a.seatNumber - b.seatNumber),
    }))
  }, [seatMap])

  const isSeatSelected = useCallback(
    (seat: ShowtimeSeat) => (hold ? heldSeatIds.has(seat.seatId) : selectedSeatIds.has(seat.id)),
    [hold, heldSeatIds, selectedSeatIds],
  )

  // Selected (or held) seats list & total price
  const selectedSeats = useMemo(() => {
    if (!seatMap?.seats) return []
    return seatMap.seats.filter(isSeatSelected)
  }, [seatMap, isSeatSelected])

  const totalPrice = useMemo(() => {
    if (hold) return Number(hold.totalAmount)
    return selectedSeats.reduce((sum, seat) => sum + Number(seat.price), 0)
  }, [hold, selectedSeats])

  const toggleSeat = (seat: ShowtimeSeat) => {
    if (hold || seat.status !== 'AVAILABLE') return

    setSelectedSeatIds((prev) => {
      const next = new Set(prev)
      if (next.has(seat.id)) {
        next.delete(seat.id)
      } else {
        next.add(seat.id)
      }
      return next
    })
  }

  const handleHoldSeats = async () => {
    if (!showtimeId || selectedSeats.length === 0 || isHolding) return
    if (!accessToken) {
      setActionError('Vui lòng đăng nhập để giữ ghế.')
      return
    }

    setIsHolding(true)
    setActionError(null)
    try {
      const booking = await createBooking(
        accessToken,
        showtimeId,
        selectedSeats.map((seat) => seat.seatId),
      )
      setHold(booking)
      await refreshSeatMap()
    } catch (holdError: unknown) {
      setActionError(holdError instanceof Error ? holdError.message : 'Không thể giữ ghế. Vui lòng thử lại.')
      if (holdError instanceof BookingError && holdError.status === 409) {
        // Someone took a seat first: show the latest statuses and let the user choose again.
        setSelectedSeatIds(new Set())
        await refreshSeatMap()
      }
    } finally {
      setIsHolding(false)
    }
  }

  const handleReleaseHold = async () => {
    if (!hold || !accessToken || isReleasing) return

    setIsReleasing(true)
    setActionError(null)
    try {
      await cancelBooking(accessToken, hold.bookingId)
      setHold(null)
      setSelectedSeatIds(new Set())
      await refreshSeatMap()
    } catch (releaseError: unknown) {
      setActionError(releaseError instanceof Error ? releaseError.message : 'Không thể hủy giữ ghế.')
    } finally {
      setIsReleasing(false)
    }
  }

  const handlePay = async () => {
    if (!hold || !isPending || !accessToken || isPaying) return

    setIsPaying(true)
    setActionError(null)
    if (paymentMethod === 'VNPAY') {
      try {
        const payment = await createVnpayPayment(accessToken, hold.bookingId)
        // Leave the page on purpose: the booking stays PENDING until VNPay's IPN confirms it.
        window.location.assign(payment.paymentUrl)
      } catch (payError: unknown) {
        setActionError(payError instanceof Error ? payError.message : 'Không thể tạo thanh toán VNPay.')
        setIsPaying(false)
      }
      return
    }
    try {
      setHold(await payBooking(accessToken, hold.bookingId, paymentMethod, simulateFailure))
      await refreshSeatMap()
    } catch (payError: unknown) {
      setActionError(payError instanceof Error ? payError.message : 'Thanh toán thất bại. Vui lòng thử lại.')
      if (payError instanceof BookingError && payError.status === 409) {
        setHold(null)
        setSelectedSeatIds(new Set())
        await refreshSeatMap()
      }
    } finally {
      setIsPaying(false)
    }
  }

  // Leaving the dialog while holding gives the seats back right away instead of after 10 minutes.
  const handleClose = () => {
    if (isPending && hold && accessToken) {
      void cancelBooking(accessToken, hold.bookingId).catch(() => {
        // Best effort: the booking still expires on the server by itself.
      })
    }
    setHold(null)
    onClose()
  }

  const getSeatBadgeColor = (seat: ShowtimeSeat, isSelected: boolean) => {
    if (isSelected) {
      return 'bg-emerald-600 text-white ring-2 ring-emerald-400 ring-offset-1 border-emerald-600 shadow-md scale-105'
    }

    switch (seat.status) {
      case 'SOLD':
        return 'bg-muted/80 text-muted-foreground/50 border-transparent cursor-not-allowed opacity-40 line-through'
      case 'HELD':
        return 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-400/40 cursor-not-allowed opacity-75'
      case 'BLOCKED':
        return 'bg-destructive/15 text-destructive border-destructive/25 cursor-not-allowed opacity-50'
      case 'AVAILABLE':
      default:
        switch (seat.seatType) {
          case 'VIP':
            return 'bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800 hover:border-purple-500 hover:scale-105 hover:bg-purple-200'
          case 'COUPLE':
            return 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:border-rose-500 hover:scale-105 hover:bg-rose-200'
          case 'REGULAR':
          default:
            return 'bg-card text-foreground border-border hover:border-primary hover:scale-105 hover:bg-primary/10'
        }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="seatmap-dialog-title"
      className="login-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
      onClose={() => {
        if (open) handleClose()
      }}
    >
      <div className="relative p-5 sm:p-7">
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Đóng sơ đồ ghế"
        >
          <X aria-hidden="true" size={20} />
        </button>

        {/* Header Info */}
        <div className="pr-12">
          <p className="section-kicker inline-flex items-center gap-2">
            <Ticket aria-hidden="true" size={16} /> Chọn ghế xem phim
          </p>
          <h2 id="seatmap-dialog-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {seatMap?.movieTitle ?? 'Sơ đồ ghế'}
          </h2>

          {seatMap && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-1.5 text-foreground">
                <MapPin size={15} className="text-primary" />
                <strong className="font-semibold">{seatMap.cinemaName}</strong> ({seatMap.roomName})
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Clock size={15} className="text-primary" />
                {timeFormatter.format(new Date(seatMap.startTime))} - {timeFormatter.format(new Date(seatMap.endTime))},{' '}
                {dateFormatter.format(new Date(seatMap.startTime))}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-bold text-primary">
                {seatMap.availableSeats}/{seatMap.totalSeats} ghế trống
              </span>
            </div>
          )}
        </div>

        {/* Content Body */}
        {isLoading ? (
          <div className="flex min-h-80 flex-col items-center justify-center" aria-live="polite" aria-busy="true">
            <LoaderCircle aria-hidden="true" className="animate-spin text-primary" size={38} />
            <p className="mt-4 text-sm font-semibold text-muted-foreground">Đang tải sơ đồ phòng chiếu…</p>
          </div>
        ) : error ? (
          <div role="alert" className="mt-7 rounded-2xl border border-destructive/25 bg-destructive/5 px-5 py-10 text-center">
            <AlertCircle aria-hidden="true" className="mx-auto text-destructive" size={36} />
            <h3 className="mt-3 text-lg font-bold">Chưa thể tải sơ đồ ghế</h3>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn-primary mt-5">
              <RotateCcw aria-hidden="true" size={16} /> Thử lại
            </button>
          </div>
        ) : seatMap ? (
          <div className="mt-6">
            {/* Screen Projection Arc */}
            <div className="relative mx-auto mb-8 max-w-xl text-center">
              <div className="h-2 w-full rounded-t-[100%] bg-gradient-to-r from-transparent via-primary/50 to-transparent shadow-[0_6px_16px_rgba(109,40,217,0.3)]" />
              <p className="mt-2.5 text-xs font-extrabold uppercase tracking-widest text-muted-foreground/80">
                Màn hình chiếu
              </p>
            </div>

            {/* Seat Map Layout */}
            <div className="mx-auto max-w-2xl overflow-x-auto rounded-2xl border border-border/60 bg-muted/20 p-4 sm:p-6">
              <div className="flex min-w-max flex-col items-center gap-2.5">
                {seatRows.map(({ rowLabel, seats }) => (
                  <div key={rowLabel} className="flex items-center gap-2 sm:gap-3">
                    {/* Left Row Indicator */}
                    <span className="w-5 text-center text-xs font-extrabold text-muted-foreground">
                      {rowLabel}
                    </span>

                    {/* Seats in Row */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      {seats.map((seat) => {
                        const isSelected = isSeatSelected(seat)
                        const isAvailable = !hold && seat.status === 'AVAILABLE'

                        return (
                          <button
                            key={seat.id}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => toggleSeat(seat)}
                            title={`Ghế ${seat.rowLabel}${seat.seatNumber} (${seat.seatType}) - ${currencyFormatter.format(
                              Number(seat.price),
                            )} [${seat.status}]`}
                            className={`group relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                              seat.seatType === 'COUPLE' ? 'w-16 sm:w-18' : ''
                            } ${getSeatBadgeColor(seat, isSelected)}`}
                          >
                            {isSelected ? (
                              <Check size={14} strokeWidth={3} />
                            ) : seat.status === 'SOLD' ? (
                              <Lock size={11} className="opacity-60" />
                            ) : seat.status === 'HELD' ? (
                              <Clock size={11} className="opacity-80" />
                            ) : seat.seatType === 'COUPLE' ? (
                              <span className="flex items-center gap-0.5 text-[10px]">
                                <Heart size={10} className="fill-current" /> {seat.rowLabel}{seat.seatNumber}
                              </span>
                            ) : (
                              <span>{seat.seatNumber}</span>
                            )}
                          </button>
                        )
                      })}
                    </div>

                    {/* Right Row Indicator */}
                    <span className="w-5 text-center text-xs font-extrabold text-muted-foreground">
                      {rowLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 rounded-2xl border border-border bg-card p-3.5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded border border-border bg-card" />
                <span>Thường (90k)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded border border-purple-300 bg-purple-100 text-purple-700" />
                <span className="font-semibold text-purple-700 dark:text-purple-400">VIP (120k)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-6 rounded border border-rose-300 bg-rose-100 text-rose-700" />
                <span className="font-semibold text-rose-700 dark:text-rose-400">Đôi (180k)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded bg-emerald-600 text-white" />
                <span className="font-bold text-emerald-600">Đang chọn</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded bg-amber-500/20 text-amber-600" />
                <span>Đang giữ</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded bg-muted/80 opacity-40 line-through" />
                <span>Đã bán / Khóa</span>
              </div>
            </div>

            {actionError && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                <AlertCircle aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {isPaid && hold && (
              <div
                role="status"
                className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400"
              >
                <CircleCheck aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
                <span>
                  <strong>Đặt vé thành công!</strong> Mã đơn #{hold.bookingId}. Chúc bạn xem phim vui vẻ.
                </span>
              </div>
            )}

            {isPending && (
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-border bg-card p-4 text-sm">
                <label className="flex items-center gap-2 font-semibold">
                  Phương thức
                  <select
                    value={paymentMethod}
                    disabled={isPaying}
                    onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
                    className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm font-medium"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method.value} value={method.value}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </label>
                {paymentMethod === 'VNPAY' ? (
                  <span className="text-muted-foreground">
                    Thẻ test NCB: 9704198526191432198 · NGUYEN VAN A · 07/15 · OTP 123456
                  </span>
                ) : (
                <label className="flex items-center gap-2 text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    disabled={isPaying}
                    onChange={(event) => setSimulateFailure(event.target.checked)}
                    className="size-4 accent-destructive"
                  />
                  Giả lập thanh toán thất bại
                </label>
                )}
              </div>
            )}

            {/* Checkout & Selection Footer */}
            <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {isPaid ? 'Ghế đã đặt' : hold ? 'Ghế đang giữ cho bạn' : 'Ghế đã chọn'}
                  </p>
                  {isPending && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                        remainingMs <= 60_000
                          ? 'bg-destructive/10 text-destructive'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      }`}
                      aria-live="off"
                      title="Thời gian giữ ghế còn lại"
                    >
                      <Clock aria-hidden="true" size={12} /> {formatCountdown(remainingMs)}
                    </span>
                  )}
                </div>
                {selectedSeats.length > 0 ? (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {selectedSeats.map((seat) => (
                      <span
                        key={seat.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-card px-2 py-0.5 text-xs font-bold text-primary shadow-xs"
                      >
                        {seat.rowLabel}{seat.seatNumber}
                        <span className="text-[10px] font-normal text-muted-foreground">({seat.seatType})</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-sm italic text-muted-foreground">Chưa chọn ghế nào</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-right">
                  <p className="text-xs font-semibold text-muted-foreground">Tạm tính</p>
                  <p className="text-xl font-extrabold text-primary sm:text-2xl">
                    {currencyFormatter.format(totalPrice)}
                  </p>
                </div>

                {isPaid ? (
                  <button type="button" onClick={handleClose} className="btn-primary min-h-12 px-6 text-sm font-extrabold">
                    <Check aria-hidden="true" size={16} /> Hoàn tất
                  </button>
                ) : hold ? (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isReleasing || isPaying}
                      onClick={handleReleaseHold}
                      className="btn-secondary min-h-12 px-5 text-sm font-bold"
                    >
                      {isReleasing ? (
                        <LoaderCircle aria-hidden="true" size={16} className="animate-spin" />
                      ) : (
                        <X aria-hidden="true" size={16} />
                      )}
                      Hủy giữ ghế
                    </button>
                    <button
                      type="button"
                      disabled={isPaying || isReleasing}
                      onClick={handlePay}
                      className="btn-primary min-h-12 px-6 text-sm font-extrabold"
                    >
                      {isPaying ? (
                        <LoaderCircle aria-hidden="true" size={16} className="animate-spin" />
                      ) : (
                        <Ticket aria-hidden="true" size={16} />
                      )}
                      Thanh toán
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={selectedSeats.length === 0 || isHolding}
                    onClick={handleHoldSeats}
                    className="btn-primary min-h-12 px-6 text-sm font-extrabold shadow-lg"
                  >
                    {isHolding ? (
                      <LoaderCircle aria-hidden="true" size={16} className="animate-spin" />
                    ) : (
                      <Sparkles aria-hidden="true" size={16} />
                    )}
                    Giữ ghế ({selectedSeats.length})
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </dialog>
  )
}
