import type { ErrorResponse } from '../types/auth'
import type { ApiResponse } from '../types/movie'
import type { CreateShowtimePayload, SeatHold, Showtime, ShowtimeSeatMap, ShowtimeView } from '../types/showtime'
import { getCsrfHeader } from './auth-api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

async function parseApiError(response: Response): Promise<Error> {
  try {
    const payload = (await response.json()) as ErrorResponse
    if (payload.details && Object.keys(payload.details).length > 0) {
      return new Error(Object.values(payload.details).join(', '))
    }
    return new Error(payload.message || 'Không thể tạo suất chiếu. Vui lòng kiểm tra lại.')
  } catch {
    if (response.status === 403) return new Error('Bạn không có quyền tạo suất chiếu.')
    if (response.status === 409) return new Error('Phòng đã có suất chiếu trong khoảng thời gian này.')
    return new Error('Không thể tạo suất chiếu. Vui lòng thử lại.')
  }
}

async function parseShowtimeViewError(response: Response): Promise<Error> {
  try {
    const payload = (await response.json()) as ErrorResponse
    return new Error(payload.message || 'Không thể tải lịch chiếu của phim.')
  } catch {
    if (response.status === 404) return new Error('Phim không tồn tại hoặc đã ngừng chiếu.')
    return new Error('Không thể tải lịch chiếu. Vui lòng thử lại.')
  }
}

async function parseSeatMapError(response: Response): Promise<Error> {
  try {
    const payload = (await response.json()) as ErrorResponse
    return new Error(payload.message || 'Không thể tải sơ đồ ghế.')
  } catch {
    if (response.status === 404) return new Error('Suất chiếu không tồn tại hoặc đã bị hủy.')
    return new Error('Không thể tải sơ đồ ghế. Vui lòng thử lại.')
  }
}

export async function getMovieShowtimes(
  movieId: number,
  from: Date,
  to: Date,
  signal?: AbortSignal,
): Promise<ShowtimeView[]> {
  const params = new URLSearchParams({
    from: from.toISOString(),
    to: to.toISOString(),
  })
  const response = await fetch(`${API_BASE_URL}/movies/${movieId}/showtimes?${params}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) throw await parseShowtimeViewError(response)

  const result = (await response.json()) as ApiResponse<ShowtimeView[]>
  return result.data
}

export async function getShowtimeSeatMap(
  showtimeId: number,
  signal?: AbortSignal,
): Promise<ShowtimeSeatMap> {
  const response = await fetch(`${API_BASE_URL}/showtimes/${showtimeId}/seats`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) throw await parseSeatMapError(response)

  const result = (await response.json()) as ApiResponse<ShowtimeSeatMap>
  return result.data
}

/** Error that keeps the HTTP status, so the UI can react to 401 / 409 differently. */
export class SeatHoldError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function parseSeatHoldError(response: Response, fallback: string): Promise<SeatHoldError> {
  if (response.status === 401) {
    return new SeatHoldError(401, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
  }
  try {
    const payload = (await response.json()) as ErrorResponse
    const message =
      payload.details && Object.keys(payload.details).length > 0
        ? Object.values(payload.details).join(', ')
        : payload.message
    return new SeatHoldError(response.status, message || fallback)
  } catch {
    if (response.status === 409) return new SeatHoldError(409, 'Ghế đã có người giữ hoặc đã bán.')
    return new SeatHoldError(response.status, fallback)
  }
}

/** Holds seats for 10 minutes. `seatIds` must be ShowtimeSeat.seatId, not ShowtimeSeat.id. */
export async function holdSeats(
  accessToken: string,
  showtimeId: number,
  seatIds: number[],
): Promise<SeatHold> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/showtimes/${showtimeId}/holds`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...csrfHeader,
    },
    body: JSON.stringify({ seatIds }),
  })

  if (!response.ok) throw await parseSeatHoldError(response, 'Không thể giữ ghế. Vui lòng thử lại.')

  const result = (await response.json()) as ApiResponse<SeatHold>
  return result.data
}

/** Releases a hold before it expires. Idempotent on the server: always 204. */
export async function releaseSeatHold(
  accessToken: string,
  showtimeId: number,
  holdToken: string,
): Promise<void> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/showtimes/${showtimeId}/holds/${holdToken}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...csrfHeader,
    },
  })

  if (!response.ok) throw await parseSeatHoldError(response, 'Không thể hủy giữ ghế. Vui lòng thử lại.')
}

export async function createAdminShowtime(
  accessToken: string,
  payload: CreateShowtimePayload,
): Promise<Showtime> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/showtimes`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...csrfHeader,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) throw await parseApiError(response)

  const result = (await response.json()) as ApiResponse<Showtime>
  return result.data
}
