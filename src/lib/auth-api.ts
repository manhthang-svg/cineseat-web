import type { ApiResponse } from '../types/movie'
import type { ErrorResponse, LoginCredentials, TokenResponse } from '../types/auth'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

let refreshRequest: Promise<string> | null = null

async function readError(response: Response, fallback: string): Promise<Error> {
  try {
    const payload = (await response.json()) as ErrorResponse
    return new Error(payload.message || fallback)
  } catch {
    return new Error(fallback)
  }
}

export async function getCsrfHeader(): Promise<Record<string, string>> {
  const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) throw await readError(response, 'Không thể khởi tạo phiên bảo mật.')

  const payload = (await response.json()) as ApiResponse<{ headerName: string; token: string }>
  return { [payload.data.headerName]: payload.data.token }
}

export async function login(credentials: LoginCredentials): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: credentials.email.trim().toLowerCase(),
      password: credentials.password,
    }),
  })

  if (!response.ok) {
    throw await readError(
      response,
      response.status === 401
        ? 'Email hoặc mật khẩu không chính xác.'
        : 'Không thể đăng nhập. Vui lòng thử lại.',
    )
  }

  const payload = (await response.json()) as ApiResponse<TokenResponse>
  return payload.data.accessToken
}

export function refreshAccessToken(): Promise<string> {
  if (refreshRequest) return refreshRequest

  refreshRequest = (async () => {
    const csrfHeader = await getCsrfHeader()
    const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...csrfHeader,
      },
    })

    if (!response.ok) throw await readError(response, 'Phiên đăng nhập đã hết hạn.')

    const payload = (await response.json()) as ApiResponse<TokenResponse>
    return payload.data.accessToken
  })().finally(() => {
    refreshRequest = null
  })

  return refreshRequest
}

export async function logout(accessToken: string): Promise<void> {
  const csrfHeader = await getCsrfHeader()
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...csrfHeader,
    },
  })

  if (!response.ok && response.status !== 401) {
    throw await readError(response, 'Không thể đăng xuất. Vui lòng thử lại.')
  }
}

export function getSubjectFromToken(token: string): string | null {
  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null

    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = decodeURIComponent(
      atob(base64)
        .split('')
        .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    const payload = JSON.parse(decoded) as { sub?: unknown }
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}
