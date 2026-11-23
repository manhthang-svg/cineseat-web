import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getSubjectFromToken, login as loginRequest, logout as logoutRequest, refreshAccessToken } from '../lib/auth-api'
import type { AuthUser, LoginCredentials } from '../types/auth'

interface AuthContextValue {
  user: AuthUser | null
  accessToken: string | null
  isAdmin: boolean
  isInitializing: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function userFromToken(token: string): AuthUser | null {
  const email = getSubjectFromToken(token)
  return email ? { email } : null
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    let active = true

    refreshAccessToken()
      .then((token) => {
        if (!active) return
        setAccessToken(token)
        setUser(userFromToken(token))
      })
      .catch(() => {
        if (!active) return
        setAccessToken(null)
        setUser(null)
      })
      .finally(() => {
        if (active) setIsInitializing(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const token = await loginRequest(credentials)
    setAccessToken(token)
    setUser(userFromToken(token) ?? { email: credentials.email.trim().toLowerCase() })
  }, [])

  const logout = useCallback(async () => {
    if (accessToken) await logoutRequest(accessToken)
    setAccessToken(null)
    setUser(null)
  }, [accessToken])

  const isAdmin = Boolean(user && user.email.toLowerCase().includes('admin'))

  const value = useMemo(
    () => ({ user, accessToken, isAdmin, isInitializing, login, logout }),
    [user, accessToken, isAdmin, isInitializing, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth phải được dùng bên trong AuthProvider')
  return context
}
