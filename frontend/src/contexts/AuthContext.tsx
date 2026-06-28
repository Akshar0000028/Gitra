import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { authApi } from '../api/client'
import type { User } from '../types'

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (token: string, user: User) => void
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem('gitra_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getStoredUser)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('gitra_token')
    if (token && !user) {
      authApi
        .me()
        .then((u) => {
          setUser(u)
          localStorage.setItem('gitra_user', JSON.stringify(u))
        })
        .catch(() => {
          localStorage.removeItem('gitra_token')
          localStorage.removeItem('gitra_user')
          setUser(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = (token: string, u: User) => {
    localStorage.setItem('gitra_token', token)
    localStorage.setItem('gitra_user', JSON.stringify(u))
    setUser(u)
  }

  const logout = () => {
    localStorage.removeItem('gitra_token')
    localStorage.removeItem('gitra_user')
    setUser(null)
  }

  const refreshUser = async () => {
    try {
      const u = await authApi.me()
      setUser(u)
      localStorage.setItem('gitra_user', JSON.stringify(u))
    } catch {
      logout()
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
