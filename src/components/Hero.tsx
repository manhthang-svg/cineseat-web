import { ArrowDown, Search, Sparkles, X } from 'lucide-react'
import type { Movie } from '../types/movie'

interface HeroProps {
  query: string
  onQueryChange: (query: string) => void
  onSearchSubmit: () => void
  featuredMovies: Movie[]
  onViewDetails?: (movie: Movie) => void
}

export function Hero({ query, onQueryChange, onSearchSubmit, featuredMovies, onViewDetails }: HeroProps) {
  return (
    <section id="top" className="relative isolate overflow-hidden border-b border-border/70">
      <div className="hero-glow" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-[1.03fr_0.97fr] lg:items-center lg:px-8 lg:py-22">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-orange-50/90 px-3.5 py-2 text-sm font-bold text-accent shadow-sm">
            <Sparkles aria-hidden="true" size={16} />
            Điểm đến cho người yêu điện ảnh
          </div>
          <h1 className="text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.045em] text-foreground sm:text-5xl lg:text-[4rem]">
            Chọn một bộ phim.
            <span className="mt-1 block bg-linear-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">Bắt đầu một cảm xúc.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            Tìm phim đang chiếu, khám phá cụm rạp và chuẩn bị cho buổi xem tiếp theo chỉ trong vài thao tác.
          </p>

          <form className="mt-8 max-w-2xl" role="search" onSubmit={(event) => { event.preventDefault(); onSearchSubmit() }}>
            <label htmlFor="movie-search" className="mb-2 block text-sm font-bold text-foreground">Bạn muốn xem phim gì?</label>
            <div className="group flex min-h-16 items-center rounded-2xl border border-border bg-card p-1.5 shadow-xl shadow-primary/10 transition-[border-color,box-shadow] duration-200 focus-within:border-primary/60 focus-within:shadow-primary/15 focus-within:ring-2 focus-within:ring-primary/15">
              <Search className="ml-3 shrink-0 text-primary" aria-hidden="true" size={21} />
              <input
                id="movie-search"
                type="search"
                value={query}
                maxLength={100}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Nhập tên phim bạn đang tìm…"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-foreground outline-none placeholder:text-muted-foreground/70"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Xóa nội dung tìm kiếm"
                >
                  <X aria-hidden="true" size={18} />
                </button>
              )}
              <button type="submit" className="hidden min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-sm font-bold text-on-primary shadow-md shadow-primary/20 transition-colors duration-200 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:block">
                Tìm phim
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span>Kết quả cập nhật tự động khi bạn nhập.</span>
              <button type="button" onClick={onSearchSubmit} className="inline-flex min-h-9 items-center gap-1.5 font-bold text-primary transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden">
                Xem kết quả <ArrowDown aria-hidden="true" size={16} />
              </button>
            </div>
          </form>
        </div>
        <PosterCollage movies={featuredMovies} onViewDetails={onViewDetails} />
      </div>
    </section>
  )
}

function PosterCollage({ movies, onViewDetails }: { movies: Movie[]; onViewDetails?: (movie: Movie) => void }) {
  const posters = movies.filter((movie) => movie.posterUrl).slice(0, 3)
  const positions = ['left-4 top-14 -rotate-6 z-0', 'left-1/2 top-0 -translate-x-1/2 z-10', 'right-4 top-14 rotate-6 z-0']

  return (
    <div className="relative mx-auto hidden h-[430px] w-full max-w-lg lg:block" aria-hidden="true">
      <div className="absolute inset-x-10 bottom-4 h-28 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
      {[0, 1, 2].map((index) => {
        const movie = posters[index]
        return (
          <div
            key={movie?.id ?? index}
            onClick={() => movie && onViewDetails?.(movie)}
            className={`absolute h-85 w-56 overflow-hidden rounded-[1.35rem] border-4 border-card bg-card shadow-2xl shadow-primary/20 transition-transform duration-300 ${positions[index]} ${
              movie && onViewDetails ? 'cursor-pointer hover:scale-105 hover:z-20' : ''
            }`}
          >
            {movie?.posterUrl ? (
              <img src={movie.posterUrl} alt="" width="448" height="680" className="h-full w-full object-cover" />
            ) : (
              <div className="poster-placeholder grid h-full w-full place-items-center" aria-hidden="true">
                <Sparkles size={42} className="text-primary/50" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-primary/55 via-transparent to-white/10" aria-hidden="true" />
            {movie && <p className="absolute inset-x-4 bottom-4 line-clamp-2 text-sm font-bold leading-5 text-white drop-shadow-md">{movie.title}</p>}
          </div>
        )
      })}
    </div>
  )
}
