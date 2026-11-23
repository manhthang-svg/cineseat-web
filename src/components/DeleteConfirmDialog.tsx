import { AlertTriangle, Info, LoaderCircle, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { deleteAdminMovie } from '../lib/admin-movie-api'
import type { Movie } from '../types/movie'

interface DeleteConfirmDialogProps {
  open: boolean
  movie: Movie | null
  onClose: () => void
  onSuccess: (deletedMovieId: number) => void
}

export function DeleteConfirmDialog({
  open,
  movie,
  onClose,
  onSuccess,
}: DeleteConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { accessToken } = useAuth()
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      setError(null)
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleClose = () => {
    if (isDeleting) return
    setError(null)
    onClose()
  }

  const handleDelete = async () => {
    if (!movie || !accessToken) {
      setError('Vui lòng đăng nhập với quyền Admin để thực hiện thao tác này.')
      return
    }

    setIsDeleting(true)
    setError(null)

    try {
      await deleteAdminMovie(accessToken, movie.id)
      onSuccess(movie.id)
      handleClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa phim. Vui lòng thử lại.')
    } finally {
      setIsDeleting(false)
    }
  }

  if (!movie) return null

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-dialog-title"
      className="login-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl"
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
      onClose={() => {
        if (open) onClose()
      }}
    >
      <div className="relative overflow-hidden rounded-3xl">
        <div className="h-2 bg-destructive" aria-hidden="true" />
        <button
          type="button"
          onClick={handleClose}
          disabled={isDeleting}
          className="absolute right-4 top-4 z-10 grid size-11 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Đóng cửa sổ"
        >
          <X aria-hidden="true" size={20} />
        </button>

        <div className="p-6 sm:p-8 text-left">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-destructive/15 text-destructive">
              <AlertTriangle aria-hidden="true" size={24} />
            </span>
            <div>
              <h2 id="delete-dialog-title" className="text-xl font-bold tracking-tight text-foreground">
                Xác nhận xóa phim
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">Hành động này không thể hoàn tác.</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-muted/40 p-4 text-sm leading-6">
            <p className="font-semibold text-foreground">
              Bạn có chắc chắn muốn xóa phim <span className="text-primary font-bold">“{movie.title}”</span> (ID: #{movie.id})?
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Lưu ý: Hệ thống sẽ đánh dấu vô hiệu hóa phim này. Nếu phim đã được gắn với suất chiếu, yêu cầu xóa sẽ bị từ chối theo quy tắc nghiệp vụ.
            </p>
          </div>

          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/25 bg-red-50 p-3 text-sm font-medium text-destructive">
              <Info aria-hidden="true" size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={handleClose}
              disabled={isDeleting}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-destructive px-5 text-sm font-bold text-on-destructive shadow-md hover:bg-destructive/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <LoaderCircle aria-hidden="true" size={18} className="animate-spin" />
                  Đang xóa…
                </>
              ) : (
                <>
                  <Trash2 aria-hidden="true" size={18} />
                  Xóa phim
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
