import type { ApiResponse, CreateMoviePayload, Movie, UpdateMoviePayload } from '../types/movie'
import type { ErrorResponse } from '../types/auth'
import { getCsrfHeader } from './auth-api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

async function parseApiError(response: Response, defaultMessage: string): Promise<Error> {
  try {
    const payload = (await response.json()) as ErrorResponse
    if (payload.details && Object.keys(payload.details).length > 0) {
      const fieldErrors = Object.values(payload.details).join(', ')
      return new Error(fieldErrors)
    }
    return new Error(payload.message || defaultMessage)
  } catch {
    return new Error(defaultMessage)
  }
}

export async function createAdminMovie(
  accessToken: string,
  payload: CreateMoviePayload,
): Promise<Movie> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/movies`, {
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

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 403
        ? 'Bạn không có quyền thực hiện thao tác này.'
        : 'Không thể thêm phim mới. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Movie>
  return result.data
}

export async function updateAdminMovie(
  accessToken: string,
  id: number,
  payload: UpdateMoviePayload,
): Promise<Movie> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/movies/${id}`, {
    method: 'PUT',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...csrfHeader,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 403
        ? 'Bạn không có quyền thực hiện thao tác này.'
        : response.status === 404
          ? 'Phim không tồn tại hoặc đã bị xóa.'
          : 'Không thể cập nhật thông tin phim. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Movie>
  return result.data
}

export async function deleteAdminMovie(accessToken: string, id: number): Promise<void> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/movies/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...csrfHeader,
    },
  })

  if (!response.ok && response.status !== 204) {
    throw await parseApiError(
      response,
      response.status === 403
        ? 'Bạn không có quyền xóa phim này.'
        : response.status === 409
          ? 'Không thể xóa phim đã có suất chiếu trong hệ thống.'
          : 'Không thể xóa phim. Vui lòng thử lại.',
    )
  }
}
