export type MovieStatus = 'ACTIVE' | 'INACTIVE'

export type MovieSort = 'LATEST' | 'OLDEST' | 'TITLE_ASC' | 'TITLE_DESC'

export interface Movie {
  id: number
  title: string
  description: string | null
  durationMinutes: number
  releaseDate: string
  posterUrl: string | null
  status: MovieStatus
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  timestamp: string
}

export interface CreateMoviePayload {
  title: string
  description?: string | null
  durationMinutes: number
  releaseDate: string
  posterUrl?: string | null
  status?: MovieStatus
}

export interface UpdateMoviePayload {
  title: string
  description?: string | null
  durationMinutes: number
  releaseDate: string
  posterUrl?: string | null
  status: MovieStatus
}
