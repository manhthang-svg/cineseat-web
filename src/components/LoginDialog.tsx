import { LoaderCircle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { Wordmark } from './Brand'

interface LoginDialogProps {
  open: boolean
  onClose: () => void
}

const demoAccounts = [
  { role: 'Người dùng', email: 'user@cinevault.demo', password: 'User123!' },
  { role: 'Quản trị viên', email: 'admin@cinevault.demo', password: 'Admin123!' },
] as const

const demoAccountsEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS === 'true'

const fieldClass =
  'peer h-12 w-full rounded-md border border-border bg-[#fafafa] px-3 pt-3.5 text-sm outline-none transition-colors focus:border-muted-foreground disabled:cursor-not-allowed aria-invalid:border-destructive/60'
const floatingLabelClass =
  'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground transition-all duration-150 peer-focus:top-3 peer-focus:text-[0.7rem] peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-[0.7rem]'

export function LoginDialog({ open, onClose }: LoginDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLParagraphElement>(null)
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
      className="login-dialog m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[400px] overflow-y-auto rounded-2xl border border-border bg-card p-0 text-card-foreground"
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
      <button
        type="button"
        onClick={close}
        disabled={isSubmitting}
        className="absolute right-3 top-3 grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        aria-label="Đóng cửa sổ đăng nhập"
      >
        <X aria-hidden="true" size={20} />
      </button>

      <form
        aria-busy={isSubmitting}
        className="px-8 pb-8 pt-11 sm:px-10"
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
            setError(requestError instanceof Error ? requestError.message : 'Không thể đăng nhập. Kiểm tra email, mật khẩu rồi thử lại.')
          } finally {
            setIsSubmitting(false)
          }
        }}
      >
        <h2 id="login-title" className="text-center">
          <span className="sr-only">Đăng nhập vào </span>
          <Wordmark className="text-[2.6rem]" />
        </h2>
        <p id="login-description" className="mx-auto mt-3 max-w-[18rem] text-center text-sm text-muted-foreground">
          Đăng nhập để giữ ghế, thanh toán và xem lại vé đã đặt.
        </p>

        <div className="mt-7 space-y-2">
          <div className="relative">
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
              placeholder=" "
              className={fieldClass}
            />
            <label htmlFor="login-email" className={floatingLabelClass}>Email</label>
          </div>

          <div className="relative">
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
              placeholder=" "
              className={`${fieldClass} pr-16`}
            />
            <label htmlFor="login-password" className={floatingLabelClass}>Mật khẩu</label>
            {password && (
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                disabled={isSubmitting}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 min-h-9 -translate-y-1/2 rounded-md px-2.5 text-sm font-semibold hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? 'Ẩn' : 'Hiện'}
              </button>
            )}
          </div>
        </div>

        <button type="submit" disabled={isSubmitting || !email || !password} className="btn-primary mt-4 w-full">
          {isSubmitting ? <><LoaderCircle aria-hidden="true" size={17} className="animate-spin" /> Đang đăng nhập…</> : 'Đăng nhập'}
        </button>

        {error && (
          <p ref={errorRef} id="login-error" role="alert" tabIndex={-1} className="mt-4 text-center text-sm text-destructive outline-none">
            {error}
          </p>
        )}

        {demoAccountsEnabled && (
          <fieldset className="mt-7">
            <div className="flex items-center gap-4" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span className="text-[0.8125rem] font-semibold text-muted-foreground">hoặc</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <legend className="sr-only">Tài khoản demo</legend>
            <p className="mt-5 text-center text-sm text-muted-foreground">Dùng thử bằng tài khoản demo</p>
            <div className="mt-2 flex justify-center gap-2">
              {demoAccounts.map((account) => {
                const selected = email === account.email && password === account.password
                return (
                  <button
                    key={account.role}
                    type="button"
                    onClick={() => selectDemoAccount(account)}
                    disabled={isSubmitting}
                    aria-pressed={selected}
                    className="min-h-9 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-primary/10"
                  >
                    {account.role}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}
      </form>
    </dialog>
  )
}
