export interface AuthUser {
  email: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface TokenResponse {
  accessToken: string
}

export interface ErrorResponse {
  code?: string
  message?: string
  details?: Record<string, string>
}
