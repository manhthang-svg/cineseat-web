import { CheckCircle2, Film, Plus, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { useDeferredValue, useEffect, useState } from 'react'
import { CinemaSection } from './components/CinemaSection'
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { MovieCard } from './components/MovieCard'
import { MovieDetailDialog } from './components/MovieDetailDialog'
import { MovieFormDialog } from './components/MovieFormDialog'
import { MovieSkeleton } from './components/MovieSkeleton'
import { MovieShowtimesDialog } from './components/MovieShowtimesDialog'
import { ShowtimeSeatMapDialog } from './components/ShowtimeSeatMapDialog'
import { Pagination } from './components/Pagination'
import { useAuth } from './context/AuthContext'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { browseMovies } from './lib/api'
import type { Movie, MovieSort, PageResponse } from './types/movie'
import type { ShowtimeSeat, ShowtimeView } from './types/showtime'

const PAGE_SIZE = 12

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
  const { isAdmin } = useAuth()
  const [activeTab, setActiveTab] = useState<'movies' | 'cinemas'>('movies')

  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const debouncedQuery = useDebouncedValue(deferredQuery, 350)
  const [sort, setSort] = useState<MovieSort>('LATEST')
  const [page, setPage] = useState(0)
  const [movies, setMovies] = useState<PageResponse<Movie>>(emptyPage)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  // Dialog States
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

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (message: string) => {
    setToastMessage(message)
    setTimeout(() => setToastMessage(null), 4000)
  }

  useEffect(() => {
    if (activeTab !== 'movies') return

    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    browseMovies({ query: debouncedQuery, page, size: PAGE_SIZE, sort, signal: controller.signal })
      .then(setMovies)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(requestError instanceof Error ? requestError.message : 'Đã xảy ra lỗi không xác định.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [activeTab, debouncedQuery, page, retryKey, sort])

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery)
    setPage(0)
  }

  const handleSortChange = (nextSort: MovieSort) => {
    setSort(nextSort)
    setPage(0)
  }

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    document.getElementById('movies')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const resetFilters = () => {
    setQuery('')
    setSort('LATEST')
    setPage(0)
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

  const handleBookSuccess = (selectedSeats: ShowtimeSeat[], totalPrice: number) => {
    setSeatMapDialogOpen(false)
    setShowtimesDialogOpen(false)
    const seatNames = selectedSeats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(', ')
    const formattedPrice = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalPrice)
    showToast(`Đã chọn ${selectedSeats.length} ghế (${seatNames}) thành công! Tổng tiền: ${formattedPrice}`)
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
    setRetryKey((key) => key + 1)
    showToast(formMode === 'create' ? `Đã thêm phim “${savedMovie.title}” thành công!` : `Đã cập nhật phim “${savedMovie.title}” thành công!`)
  }

  const handleDeleteSuccess = () => {
    setRetryKey((key) => key + 1)
    showToast('Đã xóa phim thành công khỏi hệ thống!')
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="sr-only z-50 rounded-lg bg-primary px-4 py-3 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Bỏ qua điều hướng
      </a>

      {toastMessage && (
        <div role="status" aria-live="polite" aria-atomic="true" className="toast-enter fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-950 px-4 py-3.5 text-sm font-semibold text-emerald-50 shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:mx-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-400/15">
            <CheckCircle2 aria-hidden="true" size={19} className="text-emerald-300" />
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onAddMovie={handleOpenCreate}
      />

      <main id="main-content">
        {activeTab === 'movies' ? (
          <>
            <Hero
              query={query}
              onQueryChange={handleQueryChange}
              onSearchSubmit={() => document.getElementById('movies')?.scrollIntoView({ behavior: 'smooth' })}
              featuredMovies={movies.content}
              onViewDetails={handleOpenDetail}
            />

            <section id="movies" className="scroll-mt-28 py-12 sm:py-16" aria-labelledby="movies-heading">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="surface-panel mb-7 flex flex-col gap-5 rounded-3xl p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <p className="section-kicker">Đang chiếu tại rạp</p>
                      {isAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-primary">
                          <ShieldCheck size={13} /> Chế độ Quản trị viên
                        </span>
                      )}
                    </div>
                    <h2 id="movies-heading" className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                      {debouncedQuery ? `Kết quả cho “${debouncedQuery}”` : 'Khám phá phim mới'}
                    </h2>
                    <p className="mt-2 text-sm text-muted-foreground" aria-live="polite" aria-atomic="true">
                      {isLoading ? 'Đang tải danh sách phim…' : `${movies.totalElements} phim được tìm thấy`}
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="btn-primary min-h-11 px-4 py-2 text-xs shadow-md"
                      >
                        <Plus size={18} />
                        Thêm phim mới
                      </button>
                    )}

                    <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-2.5 shadow-sm">
                      <SlidersHorizontal aria-hidden="true" className="text-primary" size={18} />
                      <label htmlFor="movie-sort" className="text-sm font-semibold text-muted-foreground">Sắp xếp</label>
                      <select
                        id="movie-sort"
                        value={sort}
                        onChange={(event) => handleSortChange(event.target.value as MovieSort)}
                        className="min-h-11 min-w-0 flex-1 cursor-pointer border-0 bg-transparent px-1 text-sm font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring min-[420px]:min-w-36"
                      >
                        <option value="LATEST">Mới phát hành</option>
                        <option value="OLDEST">Cũ nhất</option>
                        <option value="TITLE_ASC">Tên A–Z</option>
                        <option value="TITLE_DESC">Tên Z–A</option>
                      </select>
                    </div>
                  </div>
                </div>

                {error ? (
                  <ErrorState message={error} onRetry={() => setRetryKey((key) => key + 1)} />
                ) : isLoading ? (
                  <div className="movie-grid" aria-label="Đang tải phim" aria-busy="true">
                    {Array.from({ length: 8 }, (_, index) => <MovieSkeleton key={index} />)}
                  </div>
                ) : movies.content.length === 0 ? (
                  <EmptyState hasQuery={Boolean(debouncedQuery)} onReset={resetFilters} onAddMovie={isAdmin ? handleOpenCreate : undefined} />
                ) : (
                  <>
                    <div className="movie-grid">
                      {movies.content.map((movie) => (
                        <MovieCard
                          key={movie.id}
                          movie={movie}
                          isAdmin={isAdmin}
                          onViewDetails={handleOpenDetail}
                          onBook={handleOpenShowtimes}
                          onEdit={handleOpenEdit}
                          onDelete={handleOpenDelete}
                        />
                      ))}
                    </div>
                    <Pagination page={movies.page} totalPages={movies.totalPages} onPageChange={handlePageChange} />
                  </>
                )}
              </div>
            </section>
          </>
        ) : (
          <CinemaSection onShowToast={showToast} />
        )}
      </main>

      <footer className="border-t border-border/80 bg-card/75 py-9 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p><span className="font-bold text-foreground">CineVault</span> · Trải nghiệm điện ảnh, theo cách của bạn.</p>
          <p>© {new Date().getFullYear()} · Dữ liệu được cập nhật từ hệ thống rạp.</p>
        </div>
      </footer>

      {/* Movie Details Dialog */}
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
        onBookSuccess={handleBookSuccess}
      />

      {/* Admin Dialogs */}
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
    <div role="alert" className="surface-panel rounded-3xl border-destructive/25 px-6 py-12 text-center">
      <Film aria-hidden="true" className="mx-auto text-destructive" size={36} strokeWidth={1.5} />
      <h2 className="mt-4 text-lg font-bold">Chưa thể tải danh sách phim</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-red-800">{message}</p>
      <button type="button" onClick={onRetry} className="btn-primary mt-5">
        <RotateCcw aria-hidden="true" size={17} /> Thử lại
      </button>
    </div>
  )
}

function EmptyState({
  hasQuery,
  onReset,
  onAddMovie,
}: {
  hasQuery: boolean
  onReset: () => void
  onAddMovie?: () => void
}) {
  return (
    <div className="surface-panel rounded-3xl border-dashed px-6 py-14 text-center">
      <Film aria-hidden="true" className="mx-auto text-primary/60" size={40} strokeWidth={1.4} />
      <h2 className="mt-4 text-xl font-bold">{hasQuery ? 'Không tìm thấy phim phù hợp' : 'Chưa có phim đang chiếu'}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {hasQuery
          ? 'Thử một tên phim khác hoặc xóa bộ lọc để xem toàn bộ danh sách.'
          : 'Danh sách phim sẽ xuất hiện tại đây khi được cập nhật.'}
      </p>
      <div className="mt-5 flex justify-center gap-3">
        {hasQuery && (
          <button type="button" onClick={onReset} className="btn-secondary">
            <RotateCcw aria-hidden="true" size={17} /> Xóa bộ lọc
          </button>
        )}
        {onAddMovie && (
          <button type="button" onClick={onAddMovie} className="btn-primary">
            <Plus aria-hidden="true" size={17} /> Thêm phim đầu tiên
          </button>
        )}
      </div>
    </div>
  )
}

export default App
