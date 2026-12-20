import { createContext } from 'react'

export interface AuthUser {
  userId: string
  username: string
  expiresAt: number
}

export interface AuthSessionResponse extends AuthUser {
  csrfToken: string
}

export interface AuthContextValue {
  loading: boolean
  authenticated: boolean
  user: AuthUser | null
  csrfToken: string | null
  loggingOut: boolean
  error: string | null
  login: () => void
  logout: () => Promise<void>
  expireSession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
