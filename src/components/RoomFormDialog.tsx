import { DoorOpen, Info, LoaderCircle, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { createAdminRoom, updateAdminRoom } from '../lib/cinema-api'
import type { Room } from '../types/cinema'

interface RoomFormDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  cinemaId: number
  cinemaName?: string
  initialRoom?: Room | null
  onClose: () => void
  onSuccess: (room: Room) => void
}

export function RoomFormDialog({
  open,
  mode,
  cinemaId,
  cinemaName,
  initialRoom,
  onClose,
  onSuccess,
}: RoomFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const { accessToken } = useAuth()

  const [name, setName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      if (mode === 'edit' && initialRoom) {
        setName(initialRoom.name)
      } else {
        setName('')
      }
      setError(null)
      requestAnimationFrame(() => nameInputRef.current?.focus())
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, mode, initialRoom])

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

    if (!name.trim()) {
      setError('Tên phòng chiếu không được để trống.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      if (mode === 'create') {
        const created = await createAdminRoom(accessToken, cinemaId, {
          name: name.trim(),
        })
        onSuccess(created)
      } else if (mode === 'edit' && initialRoom) {
        const updated = await updateAdminRoom(accessToken, initialRoom.id, {
          name: name.trim(),
        })
        onSuccess(updated)
      }
      handleClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi lưu phòng chiếu.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="room-form-title"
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
              {mode === 'create' ? <Sparkles aria-hidden="true" size={22} /> : <DoorOpen aria-hidden="true" size={22} />}
            </span>
            <div>
              <h2 id="room-form-title" className="text-xl font-bold tracking-tight sm:text-2xl">
                {mode === 'create' ? 'Thêm phòng chiếu' : `Chỉnh sửa phòng #${initialRoom?.id}`}
              </h2>
              <p className="text-xs text-muted-foreground">
                {cinemaName ? `Thuộc cụm rạp: ${cinemaName}` : mode === 'create' ? `Cụm rạp #${cinemaId}` : ''}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-left">
            <div>
              <label htmlFor="room-name-input" className="mb-1.5 block text-sm font-semibold">
                Tên phòng chiếu <span className="text-destructive">*</span>
              </label>
              <div className="input-shell">
                <DoorOpen aria-hidden="true" size={18} className="shrink-0 text-muted-foreground" />
                <input
                  ref={nameInputRef}
                  id="room-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  required
                  placeholder="Ví dụ: Phòng 1 · IMAX Laser"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground/70"
                />
              </div>
            </div>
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
                'Tạo phòng'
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
