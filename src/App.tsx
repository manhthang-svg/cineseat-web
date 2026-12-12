import { Film, LoaderCircle, Plus, RotateCcw } from 'lucide-react'
import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { AppHeader, type AppTab } from './components/AppHeader'
import { CinemaSection } from './components/CinemaSection'
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog'
import { LoginDialog } from './components/LoginDialog'
import { MovieCard, MovieCardSkeleton, type MovieCardActions } from './components/MovieCard'
import { MovieDetailDialog } from './components/MovieDetailDialog'
import { MovieFormDialog } from './components/MovieFormDialog'
import { MovieShowtimesDialog } from './components/MovieShowtimesDialog'
import { MyBookingsSection } from './components/MyBookingsSection'
import { ShowtimeSeatMapDialog } from './components/ShowtimeSeatMapDialog'
import { useAuth } from './context/AuthContext'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { useLikedMovies } from './hooks/useLikedMovies'
import { browseMovies } from './lib/api'
import type { Movie, MovieSort, PageResponse } from './types/movie'
import type { ShowtimeView } from './types/showtime'

const PAGE_SIZE = 15

const SORT_OPTIONS: { value: MovieSort; label: string }[] = [
  { value: 'LATEST', label: 'Mới phát hành' },
  { value: 'OLDEST', label: 'Cũ nhất' },
  { value: 'TITLE_ASC', label: 'Tên A–Z' },
  { value: 'TITLE_DESC', label: 'Tên Z–A' },
]

const emptyPage: PageResponse<Movie> = {
  content: [],
  page: 0,
  size: PAGE_SIZE,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
}

function App() {
  const { isAdmin, user } = useAuth()
  const [activeTab, setActiveTab] = useState<AppTab>('movies')
  const currentTab: AppTab =
    (activeTab === 'tickets' && !user) || (activeTab === 'cinemas' && !isAdmin) ? 'movies' : activeTab
  const [loginOpen, setLoginOpen] = useState(false)

  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const debouncedQuery = useDebouncedValue(deferredQuery, 350)
  const [sort, setSort] = useState<MovieSort>('LATEST')
  const [page, setPage] = useState(0)
  const [pageInfo, setPageInfo] = useState<PageResponse<Movie>>(emptyPage)
  const [movies, setMovies] = useState<Movie[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const { liked, toggle: toggleLike } = useLikedMovies()
  const sentinelRef = useRef<HTMLDivElement>(null)

  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [movieForDetail, setMovieForDetail] = useState<Movie | null>(null)
  const [showtimesDialogOpen, setShowtimesDialogOpen] = useState(false)
  const [movieForShowtimes, setMovieForShowtimes] = useState<Movie | null>(null)
  const [seatMapDialogOpen, setSeatMapDialogOpen] = useState(false)
  const [selectedShowtimeId, setSelectedShowtimeId] = useState<number | null>(null)
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [movieToDelete, setMovieToDelete] = useState<Movie | null>(null)

  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (message: string) => {
    setToastMessage(message)
    setTimeout(() => setToastMessage(null), 4000)
  }

  useEffect(() => {
    if (currentTab !== 'movies') return

    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    browseMovies({ query: debouncedQuery, page, size: PAGE_SIZE, sort, signal: controller.signal })
      .then((data) => {
        setPageInfo(data)
        setMovies((current) => {
          if (data.page === 0) return data.content
          const known = new Set(current.map((movie) => movie.id))
          return [...current, ...data.content.filter((movie) => !known.has(movie.id))]
        })
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(requestError instanceof Error ? requestError.message : 'Đã xảy ra lỗi không xác định.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [currentTab, debouncedQuery, page, retryKey, sort])

  const canLoadMore = !isLoading && !error && !pageInfo.last && movies.length > 0

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !canLoadMore) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setPage((current) => current + 1)
    }, { rootMargin: '600px 0px' })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [canLoadMore])

  const reload = () => {
    setPage(0)
    setRetryKey((key) => key + 1)
  }

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery)
    setPage(0)
  }

  const handleSortChange = (nextSort: MovieSort) => {
    setSort(nextSort)
    setPage(0)
  }

  const handleTabChange = (tab: AppTab) => {
    setActiveTab(tab)
    window.scrollTo({ top: 0 })
  }

  const handleOpenDetail = (movie: Movie) => {
    setMovieForDetail(movie)
    setDetailDialogOpen(true)
  }

  const handleOpenShowtimes = (movie: Movie) => {
    setMovieForShowtimes(movie)
    setShowtimesDialogOpen(true)
  }

  const handleSelectShowtime = (showtime: ShowtimeView) => {
    setSelectedShowtimeId(showtime.id)
    setSeatMapDialogOpen(true)
  }

  const handleOpenCreate = () => {
    setFormMode('create')
    setSelectedMovie(null)
    setFormDialogOpen(true)
  }

  const handleOpenEdit = (movie: Movie) => {
    setFormMode('edit')
    setSelectedMovie(movie)
    setFormDialogOpen(true)
  }

  const handleOpenDelete = (movie: Movie) => {
    setMovieToDelete(movie)
    setDeleteDialogOpen(true)
  }

  const handleFormSuccess = (savedMovie: Movie) => {
    reload()
    showToast(formMode === 'create' ? `Đã thêm phim “${savedMovie.title}”.` : `Đã cập nhật phim “${savedMovie.title}”.`)
  }

  const handleDeleteSuccess = () => {
    reload()
    showToast('Đã xóa phim.')
  }

  const cardActions: MovieCardActions = {
    isAdmin,
    liked,
    onToggleLike: toggleLike,
    onViewDetails: handleOpenDetail,
    onBook: handleOpenShowtimes,
    onEdit: handleOpenEdit,
    onDelete: handleOpenDelete,
  }

  const isBrowsing = !debouncedQuery
  const isFirstLoad = isLoading && movies.length === 0
  const isEmpty = !isLoading && !error && movies.length === 0

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="sr-only z-50 rounded-lg bg-primary px-4 py-3 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Bỏ qua điều hướng
      </a>

      <AppHeader
        activeTab={currentTab}
        query={query}
        onTabChange={handleTabChange}
        onQueryChange={handleQueryChange}
        onAddMovie={handleOpenCreate}
        onLogin={() => setLoginOpen(true)}
      />

      <main id="main-content" className={user ? 'pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-0' : ''}>
        {currentTab === 'tickets' ? (
          <MyBookingsSection onShowToast={showToast} />
        ) : currentTab === 'cinemas' ? (
          <CinemaSection onShowToast={showToast} />
        ) : (
          <div className="page-container pb-14">
            <section id="all-movies" aria-labelledby="all-movies-heading" className="pt-6 sm:pt-10">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 id="all-movies-heading" className="text-2xl font-semibold tracking-tight">
                    {isBrowsing ? 'Tất cả phim' : `Kết quả cho “${debouncedQuery}”`}
                  </h1>
                  <p className="mt-0.5 text-sm text-muted-foreground" aria-live="polite">
                    {isFirstLoad ? 'Đang tải phim…' : `${pageInfo.totalElements} phim`}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <label htmlFor="movie-sort" className="text-muted-foreground">Sắp xếp</label>
                  <select
                    id="movie-sort"
                    value={sort}
                    onChange={(event) => handleSortChange(event.target.value as MovieSort)}
                    className="min-h-9 rounded-lg border border-border bg-card px-2 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
              </div>

              {error ? (
                <ErrorState message={error} onRetry={reload} />
              ) : isFirstLoad ? (
                <div className="movie-grid" aria-busy="true" aria-label="Đang tải phim">
                  {Array.from({ length: 10 }, (_, index) => <MovieCardSkeleton key={index} />)}
                </div>
              ) : isEmpty ? (
                <EmptyState hasQuery={!isBrowsing} onReset={() => handleQueryChange('')} onAddMovie={isAdmin ? handleOpenCreate : undefined} />
              ) : (
                <div className={`movie-grid transition-opacity ${isLoading && page === 0 ? 'opacity-60' : ''}`}>
                  {movies.map((movie) => <MovieCard key={movie.id} movie={movie} actions={cardActions} />)}
                </div>
              )}

              <div ref={sentinelRef} aria-hidden="true" />
              {isLoading && movies.length > 0 && page > 0 && (
                <div className="flex justify-center py-8">
                  <LoaderCircle aria-label="Đang tải thêm phim" size={26} className="animate-spin text-muted-foreground" />
                </div>
              )}
              {canLoadMore && (
                <div className="flex justify-center pt-8">
                  <button type="button" onClick={() => setPage((current) => current + 1)} className="btn-secondary">Tải thêm phim</button>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="toast-enter fixed bottom-[calc(72px+env(safe-area-inset-bottom))] left-1/2 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background shadow-[var(--shadow-float)] md:bottom-8"
        >
          {toastMessage}
        </div>
      )}

      <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} />

      <MovieDetailDialog
        open={detailDialogOpen}
        movieId={movieForDetail?.id ?? null}
        initialMovie={movieForDetail}
        isAdmin={isAdmin}
        onClose={() => setDetailDialogOpen(false)}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
      />

      <MovieShowtimesDialog
        open={showtimesDialogOpen}
        movie={movieForShowtimes}
        onClose={() => setShowtimesDialogOpen(false)}
        onSelectShowtime={handleSelectShowtime}
      />

      <ShowtimeSeatMapDialog
        open={seatMapDialogOpen}
        showtimeId={selectedShowtimeId}
        onClose={() => setSeatMapDialogOpen(false)}
      />

      <MovieFormDialog
        open={formDialogOpen}
        mode={formMode}
        initialMovie={selectedMovie}
        onClose={() => setFormDialogOpen(false)}
        onSuccess={handleFormSuccess}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        movie={movieToDelete}
        onClose={() => setDeleteDialogOpen(false)}
        onSuccess={handleDeleteSuccess}
      />
    </div>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-border px-6 py-14 text-center">
      <Film aria-hidden="true" className="mx-auto text-muted-foreground" size={40} strokeWidth={1.3} />
      <h3 className="mt-4 text-lg font-semibold">Chưa tải được danh sách phim</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">{message}</p>
      <button type="button" onClick={onRetry} className="btn-primary mt-5">
        <RotateCcw aria-hidden="true" size={16} /> Thử lại
      </button>
    </div>
  )
}

function EmptyState({ hasQuery, onReset, onAddMovie }: { hasQuery: boolean; onReset: () => void; onAddMovie?: () => void }) {
  return (
    <div className="rounded-xl border border-border px-6 py-14 text-center">
      <span className="mx-auto grid size-20 place-items-center rounded-full border-2 border-foreground">
        <Film aria-hidden="true" size={34} strokeWidth={1.4} />
      </span>
      <h3 className="mt-4 text-xl font-semibold">{hasQuery ? 'Không tìm thấy phim' : 'Chưa có phim nào'}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
        {hasQuery ? 'Thử một tên phim khác, hoặc xóa từ khóa để xem tất cả phim.' : 'Phim mới sẽ xuất hiện ở đây khi rạp cập nhật lịch chiếu.'}
      </p>
      <div className="mt-5 flex justify-center gap-3">
        {hasQuery && <button type="button" onClick={onReset} className="btn-secondary">Xóa từ khóa</button>}
        {onAddMovie && (
          <button type="button" onClick={onAddMovie} className="btn-primary">
            <Plus aria-hidden="true" size={16} /> Thêm phim đầu tiên
          </button>
        )}
      </div>
    </div>
  )
}

export default App
