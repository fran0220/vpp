/**
 * 移动端优化布局组件
 */

'use client'

import React, { ReactNode } from 'react'
import { useMobile, useMobileNavigation } from '@/hooks/useMobile'
import { Menu, X, Home, BarChart3, Settings, Bell } from 'lucide-react'

interface MobileLayoutProps {
  children: ReactNode
  title?: string
  showBackButton?: boolean
  onBackClick?: () => void
}

export default function MobileLayout({ 
  children, 
  title = "电力交易系统",
  showBackButton: _showBackButton = false,
  onBackClick: _onBackClick
}: MobileLayoutProps) {
  const { isMobile, isTablet } = useMobile()
  const { 
    isMenuOpen, 
    isSidebarOpen, 
    toggleMenu, 
    closeMenu, 
    toggleSidebar, 
    closeSidebar 
  } = useMobileNavigation()

  if (!isMobile && !isTablet) {
    // 桌面端使用原有布局
    return <>{children}</>
  }

  return (
    <div className="min-h-screen bg-background-primary">
      {/* 移动端顶部导航栏 */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background-secondary border-b border-electric-blue/30">
        <div className="flex items-center justify-between px-4 py-3">
          {/* 左侧菜单按钮 */}
          <button
            onClick={toggleSidebar}
            className="mobile-button p-2 rounded-lg bg-background-tertiary hover:bg-electric-blue/20 transition-colors"
          >
            <Menu className="w-6 h-6 text-electric-blue" />
          </button>

          {/* 中间标题 */}
          <h1 className="mobile-text-lg font-semibold text-foreground truncate mx-4">
            {title}
          </h1>

          {/* 右侧通知按钮 */}
          <button
            onClick={toggleMenu}
            className="mobile-button p-2 rounded-lg bg-background-tertiary hover:bg-electric-blue/20 transition-colors relative"
          >
            <Bell className="w-6 h-6 text-electric-blue" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-danger rounded-full"></span>
          </button>
        </div>
      </header>

      {/* 侧边栏 */}
      <aside className={`mobile-sidebar bg-background-secondary ${isSidebarOpen ? 'open' : ''}`}>
        <div className="p-4">
          {/* 侧边栏头部 */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="mobile-text-xl font-bold text-electric-blue">
              电力交易系统
            </h2>
            <button
              onClick={closeSidebar}
              className="p-2 rounded-lg hover:bg-background-tertiary transition-colors"
            >
              <X className="w-5 h-5 text-foreground" />
            </button>
          </div>

          {/* 导航菜单 */}
          <nav className="space-y-2">
            <MobileNavItem
              icon={<Home className="w-5 h-5" />}
              label="仪表盘"
              href="/"
              onClick={closeSidebar}
            />
            <MobileNavItem
              icon={<BarChart3 className="w-5 h-5" />}
              label="虚拟电厂"
              href="/virtual-power-plant"
              onClick={closeSidebar}
            />
            <MobileNavItem
              icon={<BarChart3 className="w-5 h-5" />}
              label="交易管理"
              href="/trading"
              onClick={closeSidebar}
            />
            <MobileNavItem
              icon={<BarChart3 className="w-5 h-5" />}
              label="数据管理"
              href="/data"
              onClick={closeSidebar}
            />
            <MobileNavItem
              icon={<Settings className="w-5 h-5" />}
              label="系统设置"
              href="/settings"
              onClick={closeSidebar}
            />
          </nav>
        </div>
      </aside>

      {/* 遮罩层 */}
      <div 
        className={`mobile-overlay ${isSidebarOpen ? 'show' : ''}`}
        onClick={closeSidebar}
      />

      {/* 主内容区域 */}
      <main className="pt-16 pb-20 px-4 min-h-screen">
        <div className="max-w-full mx-auto">
          {children}
        </div>
      </main>

      {/* 底部导航栏 */}
      <nav className="mobile-nav">
        <div className="flex items-center justify-around py-2">
          <MobileBottomNavItem
            icon={<Home className="w-6 h-6" />}
            label="首页"
            href="/"
            active={true}
          />
          <MobileBottomNavItem
            icon={<BarChart3 className="w-6 h-6" />}
            label="电厂"
            href="/virtual-power-plant"
          />
          <MobileBottomNavItem
            icon={<BarChart3 className="w-6 h-6" />}
            label="交易"
            href="/trading"
          />
          <MobileBottomNavItem
            icon={<Settings className="w-6 h-6" />}
            label="设置"
            href="/settings"
          />
        </div>
      </nav>

      {/* 通知下拉菜单 */}
      {isMenuOpen && (
        <div className="fixed top-16 right-4 z-40 w-80 max-w-[calc(100vw-2rem)] bg-background-secondary border border-electric-blue/30 rounded-lg shadow-lg">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="mobile-text-lg font-semibold text-foreground">通知</h3>
              <button
                onClick={closeMenu}
                className="p-1 rounded hover:bg-background-tertiary transition-colors"
              >
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>
            
            <div className="space-y-3">
              <NotificationItem
                title="市场价格更新"
                message="当前电价: 520.5 元/MWh"
                time="2分钟前"
                type="info"
              />
              <NotificationItem
                title="风险告警"
                message="检测到异常交易模式"
                time="5分钟前"
                type="warning"
              />
              <NotificationItem
                title="系统维护"
                message="系统将于今晚22:00进行维护"
                time="1小时前"
                type="info"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// 侧边栏导航项组件
interface MobileNavItemProps {
  icon: ReactNode
  label: string
  href: string
  onClick?: () => void
  active?: boolean
}

function MobileNavItem({ icon, label, href, onClick, active = false }: MobileNavItemProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
        active 
          ? 'bg-electric-blue/20 text-electric-blue' 
          : 'text-foreground hover:bg-background-tertiary'
      }`}
    >
      {icon}
      <span className="mobile-text-base">{label}</span>
    </a>
  )
}

// 底部导航项组件
interface MobileBottomNavItemProps {
  icon: ReactNode
  label: string
  href: string
  active?: boolean
}

function MobileBottomNavItem({ icon, label, href, active = false }: MobileBottomNavItemProps) {
  return (
    <a
      href={href}
      className={`flex flex-col items-center space-y-1 px-3 py-2 rounded-lg transition-colors ${
        active 
          ? 'text-electric-blue' 
          : 'text-foreground/70 hover:text-electric-blue'
      }`}
    >
      {icon}
      <span className="mobile-text-sm">{label}</span>
    </a>
  )
}

// 通知项组件
interface NotificationItemProps {
  title: string
  message: string
  time: string
  type: 'info' | 'warning' | 'error'
}

function NotificationItem({ title, message, time, type }: NotificationItemProps) {
  const getTypeColor = () => {
    switch (type) {
      case 'warning':
        return 'text-warning'
      case 'error':
        return 'text-danger'
      default:
        return 'text-electric-blue'
    }
  }

  return (
    <div className="p-3 bg-background-tertiary rounded-lg">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h4 className={`mobile-text-base font-medium ${getTypeColor()}`}>
            {title}
          </h4>
          <p className="mobile-text-sm text-foreground/80 mt-1">
            {message}
          </p>
        </div>
        <span className="mobile-text-sm text-foreground/60 ml-2">
          {time}
        </span>
      </div>
    </div>
  )
}
