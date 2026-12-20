import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError } from '../services/api/errors.ts'
import { apiRequest, getApiUrl } from '../services/api/client.ts'
import { AuthContext, type AuthSessionResponse, type AuthUser } from './authContext.ts'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [csrfToken, setCsrfToken] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const clearSession = useCallback(() => {
    setAuthenticated(false)
    setUser(null)
    setCsrfToken(null)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    void apiRequest<AuthSessionResponse>('/v1/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        if (!active) return
        if (!data) {
          clearSession()
          return
        }
        setUser({ userId: data.userId, username: data.username, expiresAt: data.expiresAt })
        setCsrfToken(data.csrfToken)
        setAuthenticated(true)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!active || (cause instanceof DOMException && cause.name === 'AbortError')) return
        clearSession()
        if (cause instanceof ApiError && cause.status === 401) {
          setError(null)
          return
        }
        setError(cause instanceof ApiError ? cause.message : 'Unable to contact the Personal Core API. Try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [clearSession])

  const login = useCallback(() => {
    setError(null)
    try {
      window.location.assign(getApiUrl('/v1/auth/login'))
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to start GitHub login.')
    }
  }, [])

  const logout = useCallback(async () => {
    if (!csrfToken) {
      clearSession()
      return
    }

    setLoggingOut(true)
    setError(null)
    try {
      await apiRequest<{ loggedOut: boolean }>('/v1/auth/logout', {
        method: 'POST',
        csrfToken,
      })
      clearSession()
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        clearSession()
        return
      }
      setError(cause instanceof ApiError ? cause.message : 'Unable to sign out. Try again.')
    } finally {
      setLoggingOut(false)
    }
  }, [clearSession, csrfToken])

  const value = useMemo(() => ({
    loading,
    authenticated,
    user,
    csrfToken,
    loggingOut,
    error,
    login,
    logout,
    expireSession: clearSession,
  }), [loading, authenticated, user, csrfToken, loggingOut, error, login, logout, clearSession])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
