'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { getRoleDisplayName } from '@/lib/auth'
import { useAuth } from '@/components/providers/AuthProvider'
import { usePathname } from 'next/navigation'
import { useAppStore } from '@/store/appStore'

const Header = () => {
  const pathname = usePathname()
  // 移动端改为打开抽屉侧边栏
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const { session, signOut } = useAuth()
  const profileRef = useRef<HTMLDivElement>(null)
  const themeMenuRef = useRef<HTMLDivElement>(null)
  const firstThemeButtonRef = useRef<HTMLButtonElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const firstUserMenuButtonRef = useRef<HTMLAnchorElement | HTMLButtonElement>(null)
  const { toggleMobileSidebar, theme, setTheme } = useAppStore()
  const [isThemeOpen, setIsThemeOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    window.location.href = '/auth/signin'
  }

  // 点击外部关闭下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false)
        setIsThemeOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false)
        setIsThemeOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // 初始聚焦：主题菜单
  useEffect(() => {
    if (isThemeOpen) {
      setTimeout(() => {
        firstThemeButtonRef.current?.focus()
      }, 0)
    }
  }, [isThemeOpen])

  // 初始聚焦：用户菜单
  useEffect(() => {
    if (isProfileOpen) {
      setTimeout(() => {
        firstUserMenuButtonRef.current?.focus()
      }, 0)
    }
  }, [isProfileOpen])

  const navigation = [
    { name: '仪表盘', href: '/dashboard', icon: '📊' },
    { name: '交易管理', href: '/trading', icon: '💰' },
    { name: '智能预测', href: '/prediction', icon: '🧠' },
    { name: '虚拟电厂', href: '/virtual-power-plant', icon: '⚡' },
    { name: '结算中心', href: '/settlement', icon: '📋' },
    { name: '数据管理', href: '/data', icon: '📈' },
  ]

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard'
    }
    return pathname.startsWith(href)
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-electric-blue rounded-lg flex items-center justify-center">
                <span className="text-background font-bold text-sm">⚡</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold text-foreground">
                  浙江省电力交易辅助系统
                </h1>
                <p className="text-xs text-foreground-muted">Power Trading Assistant</p>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive(item.href)
                    ? 'bg-background-secondary text-foreground shadow-sm border border-border'
                    : 'text-foreground-muted hover:text-foreground hover:bg-background-secondary/60'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.name}</span>
              </Link>
            ))}
          </nav>

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {/* Theme Switcher */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
              className="relative p-2 text-foreground-muted hover:text-foreground hover:bg-background-secondary rounded-lg transition-colors focus-ring"
                aria-label="主题切换"
                aria-haspopup="menu"
                aria-expanded={isThemeOpen}
                aria-controls="theme-menu"
                type="button"
              >
                <span className="text-base">🎨</span>
              </button>
              {isThemeOpen && (
                <div
                  id="theme-menu"
                  role="menu"
                  ref={themeMenuRef}
                  tabIndex={-1}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setIsThemeOpen(false)
                    }
                  }}
                  className="absolute right-0 mt-2 w-40 bg-background rounded-lg shadow-lg py-1 z-50 border border-border"
                >
                  {(['system','light','dark'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => { setTheme(t); setIsThemeOpen(false) }}
                      type="button"
                      ref={t === 'system' ? firstThemeButtonRef : undefined}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors focus-ring ${
                      theme === t ? 'text-foreground bg-background-secondary' : 'text-foreground-secondary hover:bg-background-hover hover:text-foreground'
                    }`}
                    >
                      {t === 'system' ? '跟随系统' : t === 'light' ? '浅色' : '深色'}
                      {theme === t && <span className="ml-2">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications */}
            <button className="relative p-2 text-foreground-muted hover:text-foreground hover:bg-background-secondary rounded-lg transition-colors">
              <span className="sr-only">查看通知</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5-5v5zM4 4h7m0 0v16m0-16L8 8m3-4L8 8" />
              </svg>
              <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-red-500 ring-1 ring-background"></span>
            </button>

            {/* User Avatar */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center space-x-2 text-sm px-3 py-1.5 rounded-lg hover:bg-background-secondary transition-colors focus-ring"
                aria-haspopup="menu"
                aria-expanded={isProfileOpen}
                aria-controls="user-menu"
                type="button"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-accent to-accent/80 rounded-full flex items-center justify-center shadow-sm">
                  <span className="text-background font-medium text-sm">
                    {session?.user?.name?.charAt(0) || session?.user?.username?.charAt(0) || 'U'}
                  </span>
                </div>
                <span className="hidden sm:block text-foreground font-medium">
                  {session?.user?.name || session?.user?.username || '用户'}
                </span>
                <svg className="w-4 h-4 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* User Dropdown */}
              {isProfileOpen && (
                <div
                  id="user-menu"
                  role="menu"
                  ref={userMenuRef}
                  tabIndex={-1}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setIsProfileOpen(false)
                    }
                  }}
                  className="absolute right-0 mt-2 w-48 bg-background rounded-lg shadow-lg py-1 z-50 border border-border backdrop-blur-sm"
                >
                  <div className="px-4 py-2 border-b border-border">
                    <p className="text-sm font-medium text-foreground">
                      {session?.user?.name || session?.user?.username}
                    </p>
                    <p className="text-xs text-foreground-muted">
                      {getRoleDisplayName(session?.user?.role || 'observer')}
                    </p>
                    {session?.user?.email && (
                      <p className="text-xs text-foreground-muted">{session.user.email}</p>
                    )}
                  </div>

                  <Link
                    href="/profile"
                    className="block px-4 py-2 text-sm text-foreground-secondary hover:bg-background-hover hover:text-foreground focus-ring rounded"
                    ref={firstUserMenuButtonRef as React.Ref<HTMLAnchorElement>}
                    onClick={() => setIsProfileOpen(false)}
                  >
                    个人设置
                  </Link>

                  <button
                    onClick={handleSignOut}
                    type="button"
                    className="block w-full text-left px-4 py-2 text-sm text-foreground-secondary hover:bg-background-hover hover:text-foreground focus-ring"
                  >
                    退出登录
                  </button>
                </div>
              )}
            </div>

            {/* Mobile sidebar button */}
            <button
              onClick={toggleMobileSidebar}
              className="md:hidden p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-background-secondary transition-colors"
            >
              <span className="sr-only">打开菜单</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
