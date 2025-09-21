/**
 * 用户状态管理
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: string
  username: string
  email?: string
  role: 'admin' | 'trader' | 'observer'
  name?: string
  avatar?: string
  permissions: string[]
  preferences: {
    theme: 'light' | 'dark' | 'system'
    language: 'zh-CN' | 'en-US'
    notifications: boolean
    autoRefresh: boolean
    refreshInterval: number
  }
}

export interface UserState {
  // 状态
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  // 操作
  login: (credentials: { username: string; password: string }) => Promise<void>
  logout: () => void
  updateUser: (updates: Partial<User>) => void
  updatePreferences: (preferences: Partial<User['preferences']>) => void
  clearError: () => void
  setLoading: (loading: boolean) => void
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      // 初始状态
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // 登录
      login: async (credentials) => {
        set({ isLoading: true, error: null })
        
        try {
          // 模拟登录 API 调用
          const { getFullApiUrl } = await import('@/utils/api-helper')
          const response = await fetch(getFullApiUrl('/api/auth/login'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(credentials),
          })

          if (!response.ok) {
            throw new Error('登录失败')
          }

          const userData = await response.json()
          
          const user: User = {
            id: userData.id || '1',
            username: credentials.username,
            email: userData.email,
            role: userData.role || 'trader',
            name: userData.name || credentials.username,
            avatar: userData.avatar,
            permissions: userData.permissions || ['read', 'write'],
            preferences: {
              theme: 'light',
              language: 'zh-CN',
              notifications: true,
              autoRefresh: true,
              refreshInterval: 30,
              ...userData.preferences
            }
          }

          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
        } catch (_error) {
          set({
            error: _error instanceof Error ? _error.message : '登录失败',
            isLoading: false
          })
          throw _error
        }
      },

      // 登出
      logout: () => {
        set({
          user: null,
          isAuthenticated: false,
          error: null
        })
        
        // 清除本地存储的认证信息
        localStorage.removeItem('auth-token')
      },

      // 更新用户信息
      updateUser: (updates) => {
        const { user } = get()
        if (user) {
          set({
            user: { ...user, ...updates }
          })
        }
      },

      // 更新用户偏好设置
      updatePreferences: (preferences) => {
        const { user } = get()
        if (user) {
          set({
            user: {
              ...user,
              preferences: { ...user.preferences, ...preferences }
            }
          })
        }
      },

      // 清除错误
      clearError: () => {
        set({ error: null })
      },

      // 设置加载状态
      setLoading: (loading) => {
        set({ isLoading: loading })
      }
    }),
    {
      name: 'user-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)
