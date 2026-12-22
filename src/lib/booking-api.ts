import type { ErrorResponse } from '../types/auth'
import type { ApiResponse, PageResponse } from '../types/movie'
import type { Booking, BookingDetail, PaymentMethod } from '../types/showtime'
import { getCsrfHeader } from './auth-api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

/** Error that keeps the HTTP status, so the UI can react to 401 / 409 differently. */
export class BookingError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function parseBookingError(response: Response, fallback: string): Promise<BookingError> {
  if (response.status === 401) {
    return new BookingError(401, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
  }
  try {
    const payload = (await response.json()) as ErrorResponse
    const message =
      payload.details && Object.keys(payload.details).length > 0
        ? Object.values(payload.details).join(', ')
        : payload.message
    return new BookingError(response.status, message || fallback)
  } catch {
    if (response.status === 409) return new BookingError(409, 'Ghế đã có người giữ hoặc đã bán.')
    return new BookingError(response.status, fallback)
  }
}

async function authHeaders(accessToken: string): Promise<Record<string, string>> {
  return {
    Accept: 'application/json',
    Authorization: `Bearer ${accessToken}`,
    ...(await getCsrfHeader()),
  }
}

/**
 * Holds the seats for 10 minutes and creates a PENDING booking with the same deadline.
 * `seatIds` must be ShowtimeSeat.seatId, not ShowtimeSeat.id.
 */
export async function createBooking(
  accessToken: string,
  showtimeId: number,
  seatIds: number[],
): Promise<Booking> {
  const response = await fetch(`${API_BASE_URL}/bookings`, {
    method: 'POST',
    credentials: 'include',
    headers: { ...(await authHeaders(accessToken)), 'Content-Type': 'application/json' },
    body: JSON.stringify({ showtimeId, seatIds }),
  })

  if (!response.ok) throw await parseBookingError(response, 'Không thể giữ ghế. Vui lòng thử lại.')

  const result = (await response.json()) as ApiResponse<Booking>
  return result.data
}

/** Cancels a PENDING booking and frees its seats. Idempotent on the server. */
export async function cancelBooking(accessToken: string, bookingId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/cancel`, {
    method: 'POST',
    credentials: 'include',
    headers: await authHeaders(accessToken),
  })

  if (!response.ok) throw await parseBookingError(response, 'Không thể hủy giữ ghế. Vui lòng thử lại.')
}

export async function payBooking(
  accessToken: string,
  bookingId: number,
  paymentMethod: PaymentMethod,
  simulateFailure: boolean,
): Promise<Booking> {
  const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/pay`, {
    method: 'POST',
    credentials: 'include',
    headers: { ...(await authHeaders(accessToken)), 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentMethod, simulate: simulateFailure ? 'FAILED' : 'SUCCESS' }),
  })

  if (!response.ok) throw await parseBookingError(response, 'Thanh toán thất bại. Vui lòng thử lại.')

  const result = (await response.json()) as ApiResponse<Booking>
  return result.data
}

export interface VnpayPayment {
  bookingId: number
  txnRef: string
  paymentUrl: string
  expiresAt: string
}

/** Creates a VNPay sandbox payment for a PENDING booking; the caller redirects to paymentUrl. */
export async function createVnpayPayment(accessToken: string, bookingId: number): Promise<VnpayPayment> {
  const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/vnpay`, {
    method: 'POST',
    credentials: 'include',
    headers: await authHeaders(accessToken),
  })

  if (!response.ok) throw await parseBookingError(response, 'Không thể tạo thanh toán VNPay. Vui lòng thử lại.')

  const result = (await response.json()) as ApiResponse<VnpayPayment>
  return result.data
}

export async function getMyBooking(accessToken: string, bookingId: number): Promise<BookingDetail> {
  const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
    credentials: 'include',
    headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
  })

  if (!response.ok) throw await parseBookingError(response, 'Không thể tải đơn đặt vé.')

  const result = (await response.json()) as ApiResponse<BookingDetail>
  return result.data
}

export async function getMyBookings(
  accessToken: string,
  page: number,
  size: number,
  signal?: AbortSignal,
): Promise<PageResponse<BookingDetail>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  const response = await fetch(`${API_BASE_URL}/bookings/me?${params}`, {
    credentials: 'include',
    headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
    signal,
  })

  if (!response.ok) throw await parseBookingError(response, 'Không thể tải danh sách vé. Vui lòng thử lại.')

  const result = (await response.json()) as ApiResponse<PageResponse<BookingDetail>>
  return result.data
}
