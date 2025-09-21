/**
 * 应用状态管理
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface AppState {
  // UI 状态
  sidebarCollapsed: boolean
  theme: 'light' | 'dark' | 'system'
  language: 'zh-CN' | 'en-US'
  mobileSidebarOpen: boolean
  
  // 页面状态
  currentPage: string
  pageTitle: string
  breadcrumbs: Array<{ label: string; href?: string }>
  
  // 加载状态
  globalLoading: boolean
  loadingMessage: string
  
  // 模态框状态
  modals: Map<string, { isOpen: boolean; data?: Record<string, unknown> }>
  
  // 设置
  settings: {
    autoRefresh: boolean
    refreshInterval: number
    notifications: boolean
    soundEnabled: boolean
    compactMode: boolean
  }
  
  // 操作
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  setLanguage: (language: 'zh-CN' | 'en-US') => void
  toggleMobileSidebar: () => void
  setMobileSidebarOpen: (open: boolean) => void
  
  setCurrentPage: (page: string, title: string, breadcrumbs?: Array<{ label: string; href?: string }>) => void
  
  setGlobalLoading: (loading: boolean, message?: string) => void
  
  openModal: (modalId: string, data?: Record<string, unknown>) => void
  closeModal: (modalId: string) => void
  isModalOpen: (modalId: string) => boolean
  getModalData: (modalId: string) => Record<string, unknown> | undefined
  
  updateSettings: (settings: Partial<AppState['settings']>) => void
  resetSettings: () => void
}

const defaultSettings = {
  autoRefresh: true,
  refreshInterval: 30,
  notifications: true,
  soundEnabled: true,
  compactMode: false
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // 初始状态
      sidebarCollapsed: false,
      theme: 'system',
      language: 'zh-CN',
      mobileSidebarOpen: false,
      
      currentPage: '',
      pageTitle: '',
      breadcrumbs: [],
      
      globalLoading: false,
      loadingMessage: '',
      
      modals: new Map(),
      
      settings: defaultSettings,

      // 侧边栏操作
      toggleSidebar: () => {
        set((state) => ({
          sidebarCollapsed: !state.sidebarCollapsed
        }))
      },

      setSidebarCollapsed: (collapsed) => {
        set({ sidebarCollapsed: collapsed })
      },

      // 移动端抽屉侧边栏
      toggleMobileSidebar: () => set((state) => ({ mobileSidebarOpen: !state.mobileSidebarOpen })),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),

      // 主题设置
      setTheme: (theme) => {
        set({ theme })
        // 应用主题交由 ThemeProvider 统一处理
      },

      // 语言设置
      setLanguage: (language) => {
        set({ language })
        
        // 更新 HTML lang 属性
        if (typeof document !== 'undefined') {
          document.documentElement.lang = language
        }
      },

      // 页面状态
      setCurrentPage: (page, title, breadcrumbs = []) => {
        set({
          currentPage: page,
          pageTitle: title,
          breadcrumbs
        })
        
        // 更新页面标题
        if (typeof document !== 'undefined') {
          document.title = `${title} - 浙江省电力交易辅助系统`
        }
      },

      // 全局加载状态
      setGlobalLoading: (loading, message = '') => {
        set({
          globalLoading: loading,
          loadingMessage: message
        })
      },

      // 模态框操作
      openModal: (modalId, data) => {
        set((state) => {
          const newModals = new Map(state.modals)
          newModals.set(modalId, { isOpen: true, data })
          return { modals: newModals }
        })
      },

      closeModal: (modalId) => {
        set((state) => {
          const newModals = new Map(state.modals)
          newModals.set(modalId, { isOpen: false, data: undefined })
          return { modals: newModals }
        })
      },

      isModalOpen: (modalId) => {
        const modal = get().modals.get(modalId)
        return modal?.isOpen ?? false
      },

      getModalData: (modalId) => {
        const modal = get().modals.get(modalId)
        return modal?.data
      },

      // 设置管理
      updateSettings: (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings }
        }))
      },

      resetSettings: () => {
        set({ settings: defaultSettings })
      }
    }),
    {
      name: 'app-storage',
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
        language: state.language,
        settings: state.settings
      })
    }
  )
)
