'use client'

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { hasPermission as baseHasPermission, hasRole as baseHasRole, UserRole } from '@/lib/auth'

type User = {
  id: string
  email?: string
  username?: string
  name?: string
  role?: UserRole | 'member' | 'viewer'
  permissions?: string[]
}

type Session = {
  user: User | null
}

type AuthContextType = {
  session: Session | null
  loading: boolean
  error: string | null
  signIn: (credentials: { username: string; password: string }) => Promise<boolean>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  hasRole: (user: User | null, role: UserRole) => boolean
  hasPermission: (user: User | null, permission: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const mapRole = (raw?: string): UserRole => {
    // Map Better Auth roles to UI roles
    if (!raw) return 'observer'
    if (raw === 'admin' || raw === 'owner') return 'admin'
    if (raw === 'viewer') return 'observer'
    return 'trader' // member -> trader
  }

  const fetchSession = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/auth/get-session', { cache: 'no-store', credentials: 'include' })
      if (!res.ok) throw new Error('failed')
      const data = await res.json()
      if (data && data.user) {
        const u: User = {
          id: data.user.id ?? data.user.userId ?? 'unknown',
          email: data.user.email,
          username: (data.user as any).username,
          name: data.user.name,
          role: mapRole((data.user as any).role),
          permissions: (data as any).permissions || [],
        }
        setSession({ user: u })
      } else {
        setSession({ user: null })
      }
    } catch (e) {
      setError('无法获取会话信息')
      setSession({ user: null })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSession()
  }, [fetchSession])

  const signIn = async (credentials: { username: string; password: string }) => {
    setError(null)
    try {
      const isEmail = credentials.username.includes('@')
      const endpoint = isEmail ? '/api/auth/sign-in/email' : '/api/auth/sign-in/username'
      const body = isEmail
        ? { email: credentials.username, password: credentials.password }
        : { username: credentials.username, password: credentials.password }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })
      if (!res.ok) return false
      await fetchSession()
      return true
    } catch (e) {
      setError('登录失败')
      return false
    }
  }

  const signOut = async () => {
    try {
      await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'include' })
    } catch {}
    await fetchSession()
  }

  const hasRole = (user: User | null, role: UserRole) => baseHasRole(user as any, role)
  const hasPermission = (user: User | null, permission: string) => baseHasPermission(user as any, permission)

  const value: AuthContextType = {
    session,
    loading,
    error,
    signIn,
    signOut,
    refresh: fetchSession,
    hasRole,
    hasPermission,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
