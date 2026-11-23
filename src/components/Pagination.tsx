import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps { page: number; totalPages: number; onPageChange: (page: number) => void }

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null
  const buttonClass = 'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-bold text-foreground transition-colors duration-200 hover:bg-card hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35 sm:px-4'
  return (
    <nav aria-label="Phân trang danh sách phim" className="surface-panel mx-auto mt-10 flex w-fit max-w-full items-center justify-center gap-1 rounded-2xl p-1.5">
      <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)} className={buttonClass}>
        <ChevronLeft aria-hidden="true" size={18} /><span className="hidden sm:inline">Trang trước</span>
      </button>
      <span className="min-w-22 px-2 text-center text-sm text-muted-foreground" aria-live="polite">Trang <strong className="font-extrabold text-foreground">{page + 1}</strong> / {totalPages}</span>
      <button type="button" disabled={page >= totalPages - 1} onClick={() => onPageChange(page + 1)} className={buttonClass}>
        <span className="hidden sm:inline">Trang sau</span><ChevronRight aria-hidden="true" size={18} />
      </button>
    </nav>
  )
}
