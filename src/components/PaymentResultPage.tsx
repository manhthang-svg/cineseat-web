import { AlertCircle, CircleCheck, Clock, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Wordmark } from './Brand'
import { useAuth } from '../context/AuthContext'
import { getMyBooking } from '../lib/booking-api'
import type { BookingDetail } from '../types/showtime'

const POLL_INTERVAL_MS = 2000
const MAX_POLLS = 8

const currencyFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

type ResultState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; booking: BookingDetail }

// vnp_TxnRef is "<bookingId>T<epochMillis>", created by the backend.
function bookingIdFromUrl(): number | null {
  const txnRef = new URLSearchParams(window.location.search).get('vnp_TxnRef')
  const id = Number(txnRef?.split('T')[0])
  return Number.isInteger(id) && id > 0 ? id : null
}

export function PaymentResultPage() {
  const { accessToken, isInitializing } = useAuth()
  const [state, setState] = useState<ResultState>({ kind: 'loading' })
  // Only a hint for the message: the booking status from our API is the truth, never this URL.
  const vnpResponseCode = new URLSearchParams(window.location.search).get('vnp_ResponseCode')

  useEffect(() => {
    if (isInitializing) return
    const bookingId = bookingIdFromUrl()
    if (bookingId === null) {
      setState({ kind: 'error', message: 'Đường dẫn kết quả thanh toán không hợp lệ.' })
      return
    }
    if (!accessToken) {
      setState({ kind: 'error', message: 'Bạn cần đăng nhập để xem kết quả thanh toán.' })
      return
    }

    let cancelled = false
    let polls = 0
    let timer: number | undefined

    const load = async () => {
      try {
        const booking = await getMyBooking(accessToken, bookingId)
        if (cancelled) return
        // The IPN can arrive a few seconds after the customer comes back: keep asking while PENDING.
        if (booking.status === 'PENDING' && vnpResponseCode === '00' && ++polls < MAX_POLLS) {
          timer = window.setTimeout(load, POLL_INTERVAL_MS)
          return
        }
        setState({ kind: 'done', booking })
      } catch (error: unknown) {
        if (!cancelled) {
          setState({ kind: 'error', message: error instanceof Error ? error.message : 'Không thể tải đơn đặt vé.' })
        }
      }
    }
    void load()

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [accessToken, isInitializing, vnpResponseCode])

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 px-4 py-12">
      <a href="/" className="text-2xl">
        <Wordmark />
      </a>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <ResultContent state={state} vnpResponseCode={vnpResponseCode} />
      </section>
      <a
        href="/"
        className="self-start rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
      >
        Về trang chủ
      </a>
    </main>
  )
}

function ResultContent({ state, vnpResponseCode }: { state: ResultState; vnpResponseCode: string | null }) {
  if (state.kind === 'loading') {
    return (
      <p className="flex items-center gap-2.5 text-sm font-semibold">
        <LoaderCircle aria-hidden="true" size={18} className="animate-spin" />
        Đang xác nhận thanh toán với VNPay…
      </p>
    )
  }

  if (state.kind === 'error') {
    return (
      <p role="alert" className="flex items-start gap-2.5 text-sm text-destructive">
        <AlertCircle aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
        {state.message}
      </p>
    )
  }

  const { booking } = state
  const seats = booking.seats.map((seat) => `${seat.rowLabel}${seat.seatNumber}`).join(', ')
  const summary = (
    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
      <dt className="text-muted-foreground">Mã đơn</dt>
      <dd className="font-semibold">#{booking.bookingId}</dd>
      <dt className="text-muted-foreground">Phim</dt>
      <dd className="font-semibold">{booking.movieTitle}</dd>
      <dt className="text-muted-foreground">Suất chiếu</dt>
      <dd>{new Date(booking.startTime).toLocaleString('vi-VN')}</dd>
      <dt className="text-muted-foreground">Ghế</dt>
      <dd>{seats}</dd>
      <dt className="text-muted-foreground">Tổng tiền</dt>
      <dd className="font-bold">{currencyFormatter.format(Number(booking.totalAmount))}</dd>
    </dl>
  )

  if (booking.status === 'CONFIRMED') {
    return (
      <div role="status">
        <p className="flex items-center gap-2.5 text-lg font-extrabold text-emerald-600">
          <CircleCheck aria-hidden="true" size={22} /> Thanh toán thành công
        </p>
        {summary}
      </div>
    )
  }

  if (booking.status === 'PENDING' && vnpResponseCode === '00') {
    return (
      <div role="status">
        <p className="flex items-center gap-2.5 text-lg font-extrabold text-amber-600">
          <Clock aria-hidden="true" size={22} /> Đang chờ VNPay xác nhận
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          VNPay chưa gửi kết quả. Bạn kiểm tra lại mục "Vé của tôi" sau ít phút.
        </p>
        {summary}
      </div>
    )
  }

  const reason =
    vnpResponseCode === '24'
      ? 'Bạn đã hủy giao dịch trên VNPay.'
      : booking.status === 'EXPIRED'
        ? 'Đơn đã hết thời gian giữ ghế.'
        : 'Giao dịch không thành công.'

  return (
    <div role="status">
      <p className="flex items-center gap-2.5 text-lg font-extrabold text-destructive">
        <AlertCircle aria-hidden="true" size={22} /> Thanh toán chưa hoàn tất
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        {reason}
        {booking.status === 'PENDING' && ' Ghế vẫn được giữ đến hết thời gian, bạn có thể thử thanh toán lại.'}
      </p>
      {summary}
    </div>
  )
}
