import { CalendarDays, Clock3, Film, Image, Info, LoaderCircle, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { createAdminMovie, updateAdminMovie } from '../lib/admin-movie-api'
import type { Movie, MovieStatus } from '../types/movie'

interface MovieFormDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  initialMovie?: Movie | null
  onClose: () => void
  onSuccess: (movie: Movie) => void
}

export function MovieFormDialog({
  open,
  mode,
  initialMovie,
  onClose,
  onSuccess,
}: MovieFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const { accessToken } = useAuth()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState<number>(120)
  const [releaseDate, setReleaseDate] = useState('')
  const [posterUrl, setPosterUrl] = useState('')
  const [status, setStatus] = useState<MovieStatus>('ACTIVE')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      if (mode === 'edit' && initialMovie) {
        setTitle(initialMovie.title)
        setDescription(initialMovie.description || '')
        setDurationMinutes(initialMovie.durationMinutes)
        setReleaseDate(initialMovie.releaseDate)
        setPosterUrl(initialMovie.posterUrl || '')
        setStatus(initialMovie.status)
      } else {
        setTitle('')
        setDescription('')
        setDurationMinutes(120)
        setReleaseDate(new Date().toISOString().split('T')[0])
        setPosterUrl('')
        setStatus('ACTIVE')
      }
      setError(null)
      requestAnimationFrame(() => titleInputRef.current?.focus())
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, mode, initialMovie])

  const handleClose = () => {
    if (isSubmitting) return
    setError(null)
    onClose()
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!accessToken) {
      setError('Vui lòng đăng nhập với quyền Admin để thực hiện thao tác này.')
      return
    }

    if (durationMinutes < 30 || durationMinutes > 300) {
      setError('Thời lượng phim phải từ 30 đến 300 phút.')
      return
    }

    if (!title.trim()) {
      setError('Tên phim không được để trống.')
      return
    }

    if (!releaseDate) {
      setError('Ngày phát hành không được để trống.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      if (mode === 'create') {
        const created = await createAdminMovie(accessToken, {
          title: title.trim(),
          description: description.trim() || null,
          durationMinutes,
          releaseDate,
          posterUrl: posterUrl.trim() || null,
          status,
        })
        onSuccess(created)
      } else if (mode === 'edit' && initialMovie) {
        const updated = await updateAdminMovie(accessToken, initialMovie.id, {
          title: title.trim(),
          description: description.trim() || null,
          durationMinutes,
          releaseDate,
          posterUrl: posterUrl.trim() || null,
          status,
        })
        onSuccess(updated)
      }
      handleClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi lưu thông tin phim.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="movie-form-title"
      className="login-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl"
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
      onClose={() => {
        if (open) onClose()
      }}
    >
      <div className="relative overflow-hidden rounded-3xl">
        <div className="login-dialog-accent" aria-hidden="true" />
        <button
          type="button"
          onClick={handleClose}
          disabled={isSubmitting}
          className="absolute right-4 top-4 z-10 grid size-11 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Đóng cửa sổ"
        >
          <X aria-hidden="true" size={20} />
        </button>

        <form onSubmit={handleSubmit} className="relative px-6 pb-7 pt-8 sm:px-8 sm:pb-8">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary text-on-primary shadow-lg shadow-primary/20">
              {mode === 'create' ? <Sparkles aria-hidden="true" size={22} /> : <Film aria-hidden="true" size={22} />}
            </span>
            <div>
              <h2 id="movie-form-title" className="text-xl font-bold tracking-tight sm:text-2xl">
                {mode === 'create' ? 'Thêm phim mới' : `Chỉnh sửa phim #${initialMovie?.id}`}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {mode === 'create' ? 'Nhập thông tin để đưa phim vào thư viện.' : 'Cập nhật thông tin hiển thị của bộ phim.'}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-left">
            {/* Title */}
            <div>
              <label htmlFor="movie-title-input" className="mb-1.5 block text-sm font-semibold">
                Tên phim <span className="text-destructive">*</span>
              </label>
              <div className="input-shell">
                <Film aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                <input
                  ref={titleInputRef}
                  id="movie-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={255}
                  required
                  placeholder="Ví dụ: Dune: Hành tinh cát – Phần hai"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground/70"
                />
              </div>
            </div>

            {/* Duration & Release Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="movie-duration-input" className="mb-1.5 block text-sm font-semibold">
                  Thời lượng (phút) <span className="text-destructive">*</span>
                </label>
                <div className="input-shell">
                  <Clock3 aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                  <input
                    id="movie-duration-input"
                    type="number"
                    min={30}
                    max={300}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    required
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="movie-release-date-input" className="mb-1.5 block text-sm font-semibold">
                  Ngày phát hành <span className="text-destructive">*</span>
                </label>
                <div className="input-shell">
                  <CalendarDays aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                  <input
                    id="movie-release-date-input"
                    type="date"
                    value={releaseDate}
                    onChange={(e) => setReleaseDate(e.target.value)}
                    required
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Status & Poster URL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="movie-status-select" className="mb-1.5 block text-sm font-semibold">
                  Trạng thái <span className="text-destructive">*</span>
                </label>
                <select
                  id="movie-status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MovieStatus)}
                  className="min-h-12 w-full rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm outline-none transition-colors hover:border-primary/45 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="ACTIVE">Đang hiển thị</option>
                  <option value="INACTIVE">Tạm ẩn</option>
                </select>
              </div>

              <div>
                <label htmlFor="movie-poster-input" className="mb-1.5 block text-sm font-semibold">
                  Poster URL
                </label>
                <div className="input-shell">
                  <Image aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                  <input
                    id="movie-poster-input"
                    type="url"
                    value={posterUrl}
                    onChange={(e) => setPosterUrl(e.target.value)}
                    maxLength={2048}
                    placeholder="https://..."
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground/70"
                  />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="movie-desc-input" className="mb-1.5 block text-sm font-semibold">
                Mô tả phim
              </label>
              <textarea
                id="movie-desc-input"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tóm tắt nội dung phim..."
                className="w-full rounded-2xl border border-border bg-background p-3 text-sm outline-none transition-colors hover:border-primary/45 focus:border-primary focus:bg-card focus:ring-2 focus:ring-ring/20 placeholder:text-muted-foreground/70"
              />
            </div>
          </div>

          {/* Error display */}
          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/25 bg-red-50 p-3 text-sm font-medium text-destructive">
              <Info aria-hidden="true" size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary min-w-32"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle aria-hidden="true" size={18} className="animate-spin" />
                  Đang lưu…
                </>
              ) : mode === 'create' ? (
                'Thêm phim'
              ) : (
                'Cập nhật'
              )}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
