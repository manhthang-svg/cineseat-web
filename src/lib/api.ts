import type { ApiResponse, Movie, MovieSort, PageResponse } from '../types/movie'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

interface BrowseMoviesParams { query: string; page: number; size: number; sort: MovieSort; signal?: AbortSignal }

export async function browseMovies({ query, page, size, sort, signal }: BrowseMoviesParams): Promise<PageResponse<Movie>> {
  const searchParams = new URLSearchParams({ query: query.trim(), page: String(page), size: String(size), sort })
  const response = await fetch(`${API_BASE_URL}/movies?${searchParams}`, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) {
    throw new Error(response.status >= 500 ? 'Máy chủ đang bận. Vui lòng thử lại sau.' : 'Không thể tải danh sách phim.')
  }
  const payload = (await response.json()) as ApiResponse<PageResponse<Movie>>
  return payload.data
}

export async function getMovieById(id: number, signal?: AbortSignal): Promise<Movie> {
  const response = await fetch(`${API_BASE_URL}/movies/${id}`, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Không tìm thấy thông tin phim.')
    }
    throw new Error(response.status >= 500 ? 'Máy chủ đang bận. Vui lòng thử lại sau.' : 'Không thể tải chi tiết phim.')
  }
  const payload = (await response.json()) as ApiResponse<Movie>
  return payload.data
}

