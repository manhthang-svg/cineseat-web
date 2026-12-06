import type { ErrorResponse } from '../types/auth'
import type { ApiResponse } from '../types/movie'
import type { CreateShowtimePayload, Showtime, ShowtimeSeatMap, ShowtimeView } from '../types/showtime'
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
