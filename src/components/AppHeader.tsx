import { Building2, Clapperboard, LoaderCircle, LogOut, Search, SquarePlus, Ticket, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { Avatar } from './Avatar'
import { Wordmark } from './Brand'

export type AppTab = 'movies' | 'cinemas' | 'tickets'

interface AppHeaderProps {
  activeTab: AppTab
  query: string
  onTabChange: (tab: AppTab) => void
  onQueryChange: (query: string) => void
  onAddMovie: () => void
  onLogin: () => void
}

export function AppHeader({ activeTab, query, onTabChange, onQueryChange, onAddMovie, onLogin }: AppHeaderProps) {
  const { user, isAdmin, isInitializing } = useAuth()
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  const searchField = (id: string, autoFocus = false) => (
    <div className="flex h-10 w-full items-center gap-2 rounded-lg bg-muted px-3 focus-within:ring-2 focus-within:ring-ring/40">
      <Search aria-hidden="true" size={16} className="shrink-0 text-muted-foreground" />
      <label htmlFor={id} className="sr-only">Tìm phim</label>
      <input
        id={id}
        type="search"
        value={query}
        maxLength={100}
        autoComplete="off"
        autoFocus={autoFocus}
        onChange={(event) => {
          onQueryChange(event.target.value)
          if (activeTab !== 'movies') onTabChange('movies')
        }}
        placeholder="Tìm tên phim"
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button type="button" onClick={() => onQueryChange('')} aria-label="Xóa nội dung tìm kiếm" className="grid size-5 shrink-0 place-items-center rounded-full bg-muted-foreground/60 text-card">
          <X aria-hidden="true" size={12} strokeWidth={3} />
        </button>
      )}
    </div>
  )

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
        <div className="page-container flex h-16 items-center gap-4">
          <button
            type="button"
            onClick={() => onTabChange('movies')}
            aria-label="CineVault, về trang phim"
            className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Wordmark className="text-[1.5rem] sm:text-[1.65rem]" />
          </button>

          <form role="search" onSubmit={(event) => event.preventDefault()} className="mx-auto hidden w-full max-w-[340px] md:block">
            {searchField('header-search')}
          </form>

          <nav aria-label="Điều hướng chính" className="ml-auto hidden items-center gap-1 md:flex">
            <TopTab icon={Clapperboard} label="Phim" active={activeTab === 'movies'} onClick={() => onTabChange('movies')} />
            {isAdmin && <TopTab icon={Building2} label="Cụm rạp" active={activeTab === 'cinemas'} onClick={() => onTabChange('cinemas')} />}
            {user && <TopTab icon={Ticket} label="Vé của tôi" active={activeTab === 'tickets'} onClick={() => onTabChange('tickets')} />}
            {isAdmin && <TopTab icon={SquarePlus} label="Thêm phim" active={false} onClick={onAddMovie} />}
          </nav>

          <div className="ml-auto flex items-center gap-1 md:ml-2">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((open) => !open)}
              aria-label="Tìm kiếm"
              aria-expanded={mobileSearchOpen}
              className="grid size-11 place-items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
              <Search aria-hidden="true" size={23} strokeWidth={mobileSearchOpen ? 2.6 : 1.8} />
            </button>
            {isInitializing ? (
              <span className="grid size-11 place-items-center text-muted-foreground" aria-label="Đang kiểm tra phiên đăng nhập">
                <LoaderCircle aria-hidden="true" size={20} className="animate-spin" />
              </span>
            ) : user ? (
              <AccountMenu email={user.email} isAdmin={isAdmin} onOpenTickets={() => onTabChange('tickets')} />
            ) : (
              <button type="button" onClick={onLogin} className="btn-primary">Đăng nhập</button>
            )}
          </div>
        </div>

        {mobileSearchOpen && (
          <form role="search" onSubmit={(event) => event.preventDefault()} className="border-t border-border px-4 py-2.5 md:hidden">
            {searchField('mobile-search', true)}
          </form>
        )}
      </header>

      {user && <nav
        aria-label="Điều hướng chính"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <BottomTab icon={Clapperboard} label="Phim" active={activeTab === 'movies'} onClick={() => onTabChange('movies')} />
        {isAdmin && <BottomTab icon={Building2} label="Cụm rạp" active={activeTab === 'cinemas'} onClick={() => onTabChange('cinemas')} />}
        {isAdmin && <BottomTab icon={SquarePlus} label="Thêm phim" active={false} onClick={onAddMovie} />}
        <BottomTab icon={Ticket} label="Vé của tôi" active={activeTab === 'tickets'} onClick={() => onTabChange('tickets')} />
      </nav>}
    </>
  )
}

function TopTab({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      title={label}
      className={`flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        active ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      <Icon aria-hidden="true" size={22} strokeWidth={active ? 2.4 : 1.8} />
      <span className="sr-only lg:not-sr-only">{label}</span>
    </button>
  )
}

function BottomTab({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.6875rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
        active ? 'font-semibold text-foreground' : 'text-muted-foreground'
      }`}
    >
      <Icon aria-hidden="true" size={23} strokeWidth={active ? 2.4 : 1.8} />
      {label}
    </button>
  )
}

function AccountMenu({ email, isAdmin, onOpenTickets }: { email: string; isAdmin: boolean; onOpenTickets: () => void }) {
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
    } finally {
      setIsLoggingOut(false)
      setOpen(false)
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Tài khoản"
        aria-expanded={open}
        className="grid size-11 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="story-ring">
          <span className="story-ring-inner bg-card">
            <Avatar email={email} />
          </span>
        </span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-[var(--shadow-float)]">
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-semibold" title={email}>{email}</p>
            <p className="text-xs text-muted-foreground">{isAdmin ? 'Quản trị viên' : 'Thành viên'}</p>
          </div>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenTickets() }} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted">
            <Ticket aria-hidden="true" size={18} /> Vé của tôi
          </button>
          <button type="button" role="menuitem" onClick={handleLogout} disabled={isLoggingOut} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted disabled:opacity-50">
            {isLoggingOut ? <LoaderCircle aria-hidden="true" size={18} className="animate-spin" /> : <LogOut aria-hidden="true" size={18} />}
            {isLoggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
          </button>
        </div>
      )}
    </div>
  )
}
