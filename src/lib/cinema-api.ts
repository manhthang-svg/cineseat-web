import type { ApiResponse } from '../types/movie'
import type { ErrorResponse } from '../types/auth'
import type {
  Cinema,
  CreateCinemaPayload,
  CreateRoomPayload,
  CreateSeatPayload,
  District,
  Province,
  Room,
  Seat,
  UpdateCinemaPayload,
  UpdateRoomPayload,
  UpdateSeatPayload,
  Ward,
} from '../types/cinema'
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

// ----------------------------------------------------
// Public Address APIs
// ----------------------------------------------------

export async function fetchProvinces(signal?: AbortSignal): Promise<Province[]> {
  const response = await fetch(`${API_BASE_URL}/addresses/provinces`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await parseApiError(response, 'Không thể tải danh sách Tỉnh/Thành phố.')
  }

  const result = (await response.json()) as ApiResponse<Province[]>
  return result.data
}

export async function fetchDistrictsByProvince(
  provinceCode: string,
  signal?: AbortSignal,
): Promise<District[]> {
  const response = await fetch(`${API_BASE_URL}/addresses/provinces/${provinceCode}/districts`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await parseApiError(response, 'Không thể tải danh sách Quận/Huyện.')
  }

  const result = (await response.json()) as ApiResponse<District[]>
  return result.data
}

export async function fetchWardsByDistrict(
  districtCode: string,
  signal?: AbortSignal,
): Promise<Ward[]> {
  const response = await fetch(`${API_BASE_URL}/addresses/districts/${districtCode}/wards`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await parseApiError(response, 'Không thể tải danh sách Phường/Xã.')
  }

  const result = (await response.json()) as ApiResponse<Ward[]>
  return result.data
}

// ----------------------------------------------------
// Public Cinema APIs
// ----------------------------------------------------

export async function fetchActiveCinemas(signal?: AbortSignal): Promise<Cinema[]> {
  const response = await fetch(`${API_BASE_URL}/cinemas`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await parseApiError(response, 'Không thể tải danh sách cụm rạp.')
  }

  const result = (await response.json()) as ApiResponse<Cinema[]>
  return result.data
}

export async function fetchCinemaById(id: number, signal?: AbortSignal): Promise<Cinema> {
  const response = await fetch(`${API_BASE_URL}/cinemas/${id}`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await parseApiError(response, 'Không tìm thấy thông tin rạp.')
  }

  const result = (await response.json()) as ApiResponse<Cinema>
  return result.data
}

export async function fetchRoomsByCinemaId(cinemaId: number, signal?: AbortSignal): Promise<Room[]> {
  const response = await fetch(`${API_BASE_URL}/cinemas/${cinemaId}/rooms`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await parseApiError(response, 'Không thể tải danh sách phòng chiếu.')
  }

  const result = (await response.json()) as ApiResponse<Room[]>
  return result.data
}

export async function fetchSeatsByRoomId(roomId: number, signal?: AbortSignal): Promise<Seat[]> {
  const response = await fetch(`${API_BASE_URL}/rooms/${roomId}/seats`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw await parseApiError(response, 'Không thể tải sơ đồ ghế.')
  }

  const result = (await response.json()) as ApiResponse<Seat[]>
  return result.data
}

// ----------------------------------------------------
// Admin Cinema APIs
// ----------------------------------------------------

export async function createAdminCinema(
  accessToken: string,
  payload: CreateCinemaPayload,
): Promise<Cinema> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/cinemas`, {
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
        : 'Không thể thêm rạp mới. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Cinema>
  return result.data
}

export async function updateAdminCinema(
  accessToken: string,
  id: number,
  payload: UpdateCinemaPayload,
): Promise<Cinema> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/cinemas/${id}`, {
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
        : 'Không thể cập nhật rạp. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Cinema>
  return result.data
}

export async function deleteAdminCinema(accessToken: string, id: number): Promise<void> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/cinemas/${id}`, {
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
        ? 'Bạn không có quyền xóa rạp này.'
        : response.status === 409
          ? 'Không thể xóa rạp đang có phòng chiếu hoạt động.'
          : 'Không thể xóa rạp. Vui lòng thử lại.',
    )
  }
}

// ----------------------------------------------------
// Admin Room APIs
// ----------------------------------------------------

export async function createAdminRoom(
  accessToken: string,
  cinemaId: number,
  payload: CreateRoomPayload,
): Promise<Room> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/cinemas/${cinemaId}/rooms`, {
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
        : 'Không thể tạo phòng chiếu. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Room>
  return result.data
}

export async function updateAdminRoom(
  accessToken: string,
  id: number,
  payload: UpdateRoomPayload,
): Promise<Room> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/rooms/${id}`, {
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
        : 'Không thể cập nhật phòng chiếu. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Room>
  return result.data
}

export async function deleteAdminRoom(accessToken: string, id: number): Promise<void> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/rooms/${id}`, {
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
        ? 'Bạn không có quyền xóa phòng chiếu này.'
        : response.status === 409
          ? 'Không thể xóa phòng chiếu đang có ghế hoặc suất chiếu.'
          : 'Không thể xóa phòng chiếu. Vui lòng thử lại.',
    )
  }
}

// ----------------------------------------------------
// Admin Seat APIs
// ----------------------------------------------------

export async function createAdminSeat(
  accessToken: string,
  roomId: number,
  payload: CreateSeatPayload,
): Promise<Seat> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/rooms/${roomId}/seats`, {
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
        : 'Không thể tạo ghế. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Seat>
  return result.data
}

export async function updateAdminSeat(
  accessToken: string,
  id: number,
  payload: UpdateSeatPayload,
): Promise<Seat> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/seats/${id}`, {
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
        : 'Không thể cập nhật ghế. Vui lòng kiểm tra lại.',
    )
  }

  const result = (await response.json()) as ApiResponse<Seat>
  return result.data
}

export async function deleteAdminSeat(accessToken: string, id: number): Promise<void> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/admin/seats/${id}`, {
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
        ? 'Bạn không có quyền xóa ghế này.'
        : response.status === 409
          ? 'Không thể xóa ghế đã có lịch sử đặt vé.'
          : 'Không thể xóa ghế. Vui lòng thử lại.',
    )
  }
}
