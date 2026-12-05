import { Building2, Film, Ticket, LoaderCircle, LogIn, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { Brand } from './Brand'
import { LoginDialog } from './LoginDialog'

export type AppTab = 'movies' | 'cinemas' | 'tickets'

interface HeaderProps {
  activeTab?: AppTab
  onTabChange?: (tab: AppTab) => void
  onAddMovie?: () => void
}

export function Header({ activeTab = 'movies', onTabChange }: HeaderProps) {
  const { user, isAdmin, isInitializing, logout } = useAuth()
  const [loginOpen, setLoginOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
    } finally {
      setIsLoggingOut(false)
    }
  }

  const navItemClass = (active: boolean) =>
    `inline-flex min-h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[390px]:gap-2 min-[390px]:px-3 min-[390px]:text-sm md:flex-none ${
      active
        ? 'bg-card text-primary shadow-sm'
        : 'text-muted-foreground hover:bg-card/65 hover:text-foreground'
    }`

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/88 backdrop-blur-xl">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 md:min-h-18 md:grid-cols-[1fr_auto_1fr] md:py-0 lg:px-8">
          <Brand />

          <nav aria-label="Điều hướng chính" className={`col-span-2 row-start-2 grid w-full min-w-0 ${user ? 'grid-cols-3' : 'grid-cols-2'} items-center rounded-2xl bg-muted/70 p-1 md:col-span-1 md:col-start-2 md:row-start-1 md:flex md:w-auto`}>
            <button
              type="button"
              onClick={() => onTabChange?.('movies')}
              aria-current={activeTab === 'movies' ? 'page' : undefined}
              className={navItemClass(activeTab === 'movies')}
            >
              <Film aria-hidden="true" size={18} />
              <span>Phim đang chiếu</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange?.('cinemas')}
              aria-current={activeTab === 'cinemas' ? 'page' : undefined}
              className={navItemClass(activeTab === 'cinemas')}
            >
              <Building2 aria-hidden="true" size={18} />
              <span className="sm:hidden">Cụm rạp</span>
              <span className="hidden sm:inline">Cụm rạp & phòng chiếu</span>
            </button>
            {user && (
              <button
                type="button"
                onClick={() => onTabChange?.('tickets')}
                aria-current={activeTab === 'tickets' ? 'page' : undefined}
                className={navItemClass(activeTab === 'tickets')}
              >
                <Ticket aria-hidden="true" size={18} />
                <span>Vé của tôi</span>
              </button>
            )}
          </nav>

          <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-1.5 justify-self-end sm:gap-2 md:col-start-3">
            {isInitializing ? (
              <span className="grid size-11 place-items-center text-muted-foreground" aria-label="Đang kiểm tra phiên đăng nhập">
                <LoaderCircle aria-hidden="true" size={19} className="animate-spin" />
              </span>
            ) : user ? (
              <>
                <span className="hidden max-w-52 items-center gap-2 rounded-xl border border-border/70 bg-muted/60 px-3 py-2 text-sm font-semibold text-foreground lg:inline-flex">
                  {isAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-1.5 py-0.5 text-xs font-bold text-primary">
                      <ShieldCheck aria-hidden="true" size={14} /> Admin
                    </span>
                  ) : (
                    <UserRound aria-hidden="true" size={17} className="text-primary" />
                  )}
                  <span className="truncate" title={user.email}>{user.email}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:bg-red-50 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={isLoggingOut ? 'Đang đăng xuất' : 'Đăng xuất'}
                >
                  {isLoggingOut ? <LoaderCircle aria-hidden="true" size={18} className="animate-spin" /> : <LogOut aria-hidden="true" size={18} />}
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setLoginOpen(true)} className="btn-primary min-h-11 px-3.5 sm:px-5">
                <LogIn aria-hidden="true" size={18} />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  )
}
