import { Armchair, Info, LoaderCircle, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { createAdminSeat, updateAdminSeat } from '../lib/cinema-api'
import type { Seat, SeatType } from '../types/cinema'

interface SeatFormDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  roomId: number
  roomName?: string
  initialSeat?: Seat | null
  onClose: () => void
  onSuccess: (seat: Seat) => void
}

export function SeatFormDialog({
  open,
  mode,
  roomId,
  roomName,
  initialSeat,
  onClose,
  onSuccess,
}: SeatFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const rowInputRef = useRef<HTMLInputElement>(null)
  const { accessToken } = useAuth()

  const [rowLabel, setRowLabel] = useState('A')
  const [seatNumber, setSeatNumber] = useState(1)
  const [seatType, setSeatType] = useState<SeatType>('REGULAR')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      if (mode === 'edit' && initialSeat) {
        setRowLabel(initialSeat.rowLabel)
        setSeatNumber(initialSeat.seatNumber)
        setSeatType(initialSeat.seatType)
      } else {
        setRowLabel('A')
        setSeatNumber(1)
        setSeatType('REGULAR')
      }
      setError(null)
      requestAnimationFrame(() => rowInputRef.current?.focus())
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, mode, initialSeat])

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

    if (!rowLabel.trim()) {
      setError('Hàng ghế không được để trống.')
      return
    }

    if (!seatNumber || seatNumber < 1) {
      setError('Số ghế phải lớn hơn 0.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      if (mode === 'create') {
        const created = await createAdminSeat(accessToken, roomId, {
          rowLabel: rowLabel.trim().toUpperCase(),
          seatNumber: Number(seatNumber),
          seatType,
        })
        onSuccess(created)
      } else if (mode === 'edit' && initialSeat) {
        const updated = await updateAdminSeat(accessToken, initialSeat.id, {
          rowLabel: rowLabel.trim().toUpperCase(),
          seatNumber: Number(seatNumber),
          seatType,
        })
        onSuccess(updated)
      }
      handleClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi lưu thông tin ghế.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="seat-form-title"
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
              {mode === 'create' ? <Sparkles aria-hidden="true" size={22} /> : <Armchair aria-hidden="true" size={22} />}
            </span>
            <div>
              <h2 id="seat-form-title" className="text-xl font-bold tracking-tight sm:text-2xl">
                {mode === 'create' ? 'Thêm ghế mới' : `Chỉnh sửa ghế #${initialSeat?.id}`}
              </h2>
              <p className="text-xs text-muted-foreground">
                {roomName ? `Phòng: ${roomName}` : `Phòng #${roomId}`}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-left">
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="seat-row-input" className="mb-1.5 block text-sm font-semibold">
                  Hàng ghế <span className="text-destructive">*</span>
                </label>
                <div className="input-shell">
                  <input
                    ref={rowInputRef}
                    id="seat-row-input"
                    type="text"
                    value={rowLabel}
                    onChange={(e) => setRowLabel(e.target.value.toUpperCase())}
                    maxLength={10}
                    required
                    placeholder="Ví dụ: A"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-center font-bold text-sm uppercase outline-none placeholder:text-muted-foreground/70"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="seat-number-input" className="mb-1.5 block text-sm font-semibold">
                  Số ghế <span className="text-destructive">*</span>
                </label>
                <div className="input-shell">
                  <input
                    id="seat-number-input"
                    type="number"
                    min={1}
                    max={100}
                    value={seatNumber}
                    onChange={(e) => setSeatNumber(Number(e.target.value))}
                    required
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-center font-bold text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="seat-type-select" className="mb-1.5 block text-sm font-semibold">
                Loại ghế <span className="text-destructive">*</span>
              </label>
              <select
                id="seat-type-select"
                value={seatType}
                onChange={(e) => setSeatType(e.target.value as SeatType)}
                className="min-h-12 w-full rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm outline-none transition-colors hover:border-primary/45 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="REGULAR">REGULAR (Ghế thường)</option>
                <option value="VIP">Ghế VIP</option>
                <option value="COUPLE">Ghế đôi · Sweetbox</option>
              </select>
            </div>

            {/* Seat preview badge */}
            <div className="rounded-2xl border border-border bg-muted/40 p-3 text-center">
              <span className="text-xs text-muted-foreground">Mã ghế dự kiến:</span>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-sm font-bold shadow-sm ${
                    seatType === 'VIP'
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                      : seatType === 'COUPLE'
                        ? 'bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-500/30'
                        : 'bg-primary/15 text-primary border border-primary/25'
                  }`}
                >
                  <Armchair size={16} />
                  {rowLabel.trim().toUpperCase() || '?'}{seatNumber || '?'} ({seatType})
                </span>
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
                'Thêm ghế'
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
