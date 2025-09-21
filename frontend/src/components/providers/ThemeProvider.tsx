'use client'

import { ReactNode, useEffect } from 'react'
import { useAppStore } from '@/store/appStore'

interface ThemeProviderProps {
  children: ReactNode
}

export default function ThemeProvider({ children }: ThemeProviderProps) {
  const { theme, setTheme, settings } = useAppStore()

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = (currentTheme: 'light' | 'dark' | 'system') => {
      const isDark = currentTheme === 'system' ? mq.matches : currentTheme === 'dark'
      // 互斥切换 dark/light 类，便于在 CSS 中提供两套令牌
      document.documentElement.classList.toggle('dark', isDark)
      document.documentElement.classList.toggle('light', !isDark)
      // color-scheme 可帮助浏览器渲染滚动条/表单控件
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
    }

    // 初始化应用主题
    applyTheme(theme)

    // 紧凑模式开关 - 通过 html.compact 控制根字号
    document.documentElement.classList.toggle('compact', settings?.compactMode)

    // 监听系统主题变化（仅当选择 system 时）
    const onChange = (e: MediaQueryListEvent) => {
      if (useAppStore.getState().theme === 'system') {
        document.documentElement.classList.toggle('dark', e.matches)
        document.documentElement.classList.toggle('light', !e.matches)
        document.documentElement.style.colorScheme = e.matches ? 'dark' : 'light'
      }
    }
    mq.addEventListener('change', onChange)

    return () => {
      mq.removeEventListener('change', onChange)
    }
  }, [theme, setTheme, settings?.compactMode])

  return <>{children}</>
}
