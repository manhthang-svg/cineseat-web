import {
  Check,
  Clapperboard,
  Eye,
  EyeOff,
  Film,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'

interface LoginDialogProps {
  open: boolean
  onClose: () => void
}

const demoAccounts = [
  {
    role: 'Người dùng',
    description: 'Khám phá phim và cụm rạp',
    email: 'user@cinevault.demo',
    password: 'User123!',
    icon: UserRound,
  },
  {
    role: 'Quản trị viên',
    description: 'Quản lý nội dung hệ thống',
    email: 'admin@cinevault.demo',
    password: 'Admin123!',
    icon: ShieldCheck,
  },
] as const

const demoAccountsEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS === 'true'

export function LoginDialog({ open, onClose }: LoginDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      requestAnimationFrame(() => emailRef.current?.focus())
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  const close = () => {
    if (isSubmitting) return
    setError(null)
    setPassword('')
    setShowPassword(false)
    onClose()
  }

  const selectDemoAccount = (account: (typeof demoAccounts)[number]) => {
    setEmail(account.email)
    setPassword(account.password)
    setError(null)
    requestAnimationFrame(() => emailRef.current?.focus())
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="login-title"
      aria-describedby="login-description"
      className="login-dialog m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-4xl overflow-hidden rounded-[1.75rem] border border-border bg-card p-0 text-card-foreground shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)]"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClose={() => {
        if (open) onClose()
      }}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) close()
      }}
    >
      <div className="grid max-h-[calc(100dvh-1.5rem)] md:grid-cols-[0.88fr_1.12fr] sm:max-h-[calc(100dvh-3rem)]">
        <aside className="login-dialog-visual relative hidden overflow-hidden p-8 text-white md:flex md:flex-col md:justify-between lg:p-10" aria-hidden="true">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-bold backdrop-blur-sm">
              <Clapperboard size={19} /> CineVault
            </div>
            <div className="mt-12 max-w-xs">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-violet-100">
                <Sparkles size={17} /> Không gian điện ảnh của bạn
              </span>
              <p className="mt-4 text-3xl font-extrabold leading-tight tracking-tight lg:text-4xl">
                Mỗi suất chiếu bắt đầu bằng một câu chuyện.
              </p>
              <p className="mt-4 text-sm leading-6 text-violet-100/90">
                Đăng nhập để khám phá phim đang chiếu và quản lý trải nghiệm điện ảnh trên cùng một nền tảng.
              </p>
            </div>
          </div>
          <div className="relative mt-10 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15"><Film size={20} /></span>
              <div>
                <p className="text-sm font-bold">Trải nghiệm liền mạch</p>
                <p className="mt-0.5 text-xs leading-5 text-violet-100/80">Phim, cụm rạp và phòng chiếu trong một nơi.</p>
              </div>
            </div>
          </div>
        </aside>

        <div className="relative min-h-0 overflow-y-auto bg-card">
          <button
            type="button"
            onClick={close}
            disabled={isSubmitting}
            className="absolute right-4 top-4 z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-transparent text-muted-foreground transition-[background-color,border-color,color] duration-200 hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Đóng cửa sổ đăng nhập"
          >
            <X aria-hidden="true" size={20} />
          </button>

          <form
            aria-busy={isSubmitting}
            className="px-5 pb-6 pt-7 sm:px-8 sm:pb-8 sm:pt-9 lg:px-10"
            onSubmit={async (event) => {
              event.preventDefault()
              setError(null)
              setIsSubmitting(true)
              try {
                await login({ email, password })
                setPassword('')
                setShowPassword(false)
                onClose()
              } catch (requestError) {
                setError(requestError instanceof Error ? requestError.message : 'Không thể đăng nhập. Vui lòng thử lại.')
              } finally {
                setIsSubmitting(false)
              }
            }}
          >
            <div className="flex items-start gap-3 pr-12">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-on-primary shadow-lg shadow-primary/20 md:hidden">
                <Clapperboard aria-hidden="true" size={21} />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Tài khoản CineVault</p>
                <h2 id="login-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Chào mừng trở lại</h2>
              </div>
            </div>
            <p id="login-description" className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              Nhập thông tin tài khoản để tiếp tục hành trình điện ảnh của bạn.
            </p>

            {demoAccountsEnabled && (
              <fieldset className="mt-6">
                <legend className="text-sm font-bold text-foreground">Đăng nhập nhanh</legend>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Chọn tài khoản demo phù hợp với vai trò bạn muốn trải nghiệm.</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {demoAccounts.map((account) => {
                    const Icon = account.icon
                    const selected = email === account.email && password === account.password
                    return (
                      <button
                        key={account.role}
                        type="button"
                        onClick={() => selectDemoAccount(account)}
                        disabled={isSubmitting}
                        aria-pressed={selected}
                        className="group relative min-h-[5.5rem] cursor-pointer rounded-2xl border border-border bg-background p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/45 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:shadow-sm"
                      >
                        <span className="flex items-start gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-primary transition-colors duration-200 group-aria-pressed:bg-primary group-aria-pressed:text-on-primary">
                            <Icon aria-hidden="true" size={18} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2 text-sm font-bold text-foreground">
                              {account.role}
                              {selected && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Check aria-hidden="true" size={13} strokeWidth={3} /></span>}
                            </span>
                            <span className="mt-1 block text-xs leading-5 text-muted-foreground">{account.description}</span>
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                <div className="my-5 flex items-center gap-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">Hoặc dùng tài khoản của bạn</span>
                  <span className="h-px flex-1 bg-border" />
                </div>
              </fieldset>
            )}

            <div className={demoAccountsEnabled ? 'space-y-4' : 'mt-7 space-y-4'}>
              <div>
                <label htmlFor="login-email" className="mb-2 block text-sm font-semibold">Địa chỉ email</label>
                <div className="input-shell">
                  <Mail aria-hidden="true" size={19} className="shrink-0 text-muted-foreground" />
                  <input
                    ref={emailRef}
                    id="login-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    value={email}
                    onChange={(event) => { setEmail(event.target.value); if (error) setError(null) }}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={100}
                    required
                    disabled={isSubmitting}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-error' : undefined}
                    placeholder="ban@example.com"
                    className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground/70 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="login-password" className="text-sm font-semibold">Mật khẩu</label>
                  <span className="text-xs text-muted-foreground">Tối đa 72 ký tự</span>
                </div>
                <div className="input-shell">
                  <LockKeyhole aria-hidden="true" size={19} className="shrink-0 text-muted-foreground" />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => { setPassword(event.target.value); if (error) setError(null) }}
                    autoComplete="current-password"
                    maxLength={72}
                    required
                    disabled={isSubmitting}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-error' : undefined}
                    placeholder="Nhập mật khẩu"
                    className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground/70 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    disabled={isSubmitting}
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" size={19} /> : <Eye aria-hidden="true" size={19} />}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div ref={errorRef} id="login-error" role="alert" tabIndex={-1} className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-red-50 px-3.5 py-3 text-sm font-medium leading-5 text-destructive outline-none focus-visible:ring-2 focus-visible:ring-destructive/40">
                <ShieldCheck aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary mt-5 min-h-12 w-full">
              {isSubmitting ? <><LoaderCircle aria-hidden="true" size={18} className="animate-spin" />Đang đăng nhập…</> : <><LogIn aria-hidden="true" size={18} />Đăng nhập</>}
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs leading-5 text-muted-foreground">
              <LockKeyhole aria-hidden="true" size={14} className="shrink-0 text-primary" />
              Thông tin của bạn được truyền qua kết nối bảo mật.
            </p>
          </form>
        </div>

<div className="



"></div>      </div>
    </dialog>
  )
}
