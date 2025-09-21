'use client'

import { useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAppStore } from '@/store/appStore'
import { useAuth } from '@/components/providers/AuthProvider'
import { hasRole } from '@/lib/auth'

const Sidebar = () => {
  const pathname = usePathname()
  const { sidebarCollapsed, toggleSidebar, mobileSidebarOpen, setMobileSidebarOpen } = useAppStore()
  const { session } = useAuth()
  const navRef = useRef<HTMLElement>(null)
  const scrollPositionRef = useRef<number>(0)

  // 保存当前滚动位置（在导航前保存当前位置）
  const saveCurrentScrollPosition = () => {
    if (navRef.current) {
      scrollPositionRef.current = navRef.current.scrollTop
    }
  }

  // 恢复到保存的滚动位置
  const restoreScrollPosition = () => {
    if (navRef.current) {
      navRef.current.scrollTop = scrollPositionRef.current
    }
  }

  // 监听路由变化，恢复到保存的滚动位置
  useEffect(() => {
    const timer = setTimeout(() => {
      restoreScrollPosition()
    }, 100)
    return () => clearTimeout(timer)
  }, [pathname])

  // 基础导航菜单
  const baseNavigation = [
    {
      name: '概览',
      items: [
        { name: '仪表盘', href: '/dashboard', icon: '📊' },
        { name: '实时监控', href: '/monitor', icon: '📡' },
      ]
    },
    {
      name: '交易管理',
      items: [
        { name: '报价策略', href: '/trading', icon: '💰' },
        { name: '历史记录', href: '/trading/history', icon: '📜' },
        { name: '市场分析', href: '/market/analysis', icon: '📈' },
      ]
    },
    {
      name: '智能预测',
      items: [
        { name: '电价预测', href: '/prediction', icon: '🧠' },
        { name: '负荷预测', href: '/prediction/load', icon: '⚡' },
        { name: '模型管理', href: '/prediction/models', icon: '🔧' },
      ]
    },
    {
      name: '结算中心',
      items: [
        { name: '结算报告', href: '/settlement', icon: '📋' },
        { name: '财务汇总', href: '/settlement/financial', icon: '💼' },
        { name: '偏差分析', href: '/settlement/deviation', icon: '⚖️' },
      ]
    },
    {
      name: '虚拟电厂',
      items: [
        { name: '电厂管理', href: '/virtual-power-plant', icon: '⚡' },
        { name: '电站管理', href: '/virtual-power-plant/stations', icon: '🏭' },
        { name: '聚合监控', href: '/virtual-power-plant/monitoring', icon: '📊' },
        { name: '评级管理', href: '/virtual-power-plant/rating', icon: '⭐' },
      ]
    },
    {
      name: '数据管理',
      items: [
        { name: '市场数据', href: '/data', icon: '📈' },
        { name: '机组信息', href: '/data/units', icon: '⚙️' },
        { name: '数据采集', href: '/data/market-collection', icon: '🌐' },
        { name: '数据导出', href: '/data/export', icon: '📤' },
      ]
    },
    {
      name: '风险管理',
      items: [
        { name: '风险评估', href: '/reports/risk', icon: '⚡' },
        { name: 'VaR计算', href: '/reports/risk', icon: '📊' },
        { name: '压力测试', href: '/reports/risk', icon: '🔬' },
      ]
    },
    {
      name: '智能报表',
      items: [
        { name: '报表系统', href: '/reports/intelligent', icon: '📋' },
        { name: '运营报告', href: '/reports/operational', icon: '📊' },
        { name: '财务报告', href: '/reports/financial', icon: '💼' },
        { name: '合规报告', href: '/reports/compliance', icon: '✅' },
      ]
    },
    {
      name: '系统管理',
      items: [
        { name: '系统监控', href: '/system/monitoring', icon: '📊' },
        { name: '性能优化', href: '/system/optimization', icon: '⚡' },
        { name: '安全合规', href: '/system/security', icon: '🔒' },
        { name: '浙江对接', href: '/system/zhejiang', icon: '🌐' },
      ]
    }
  ]

  // 动态生成导航菜单
  const navigation = [...baseNavigation]

  // 管理员菜单
  if (session?.user && hasRole(session.user, 'admin')) {
    navigation.push({
      name: '管理员功能',
      items: [
        { name: '用户管理', href: '/admin/users', icon: '👥' },
        { name: '系统设置', href: '/admin/settings', icon: '⚙️' },
        { name: '日志管理', href: '/admin/logs', icon: '📋' },
      ]
    })
  }

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard'
    }
    return pathname.startsWith(href)
  }

  return (
    <>
    {/* Desktop Sidebar */}
    <div className={`hidden md:block fixed left-2 top-16 h-full bg-background-secondary border-r border-border text-foreground transition-all duration-300 z-30 ${sidebarCollapsed ? 'w-12' : 'w-36'}`}>
      <div className="flex flex-col h-full">
        {/* Sidebar Header */}
        <div className="flex items-center justify-between p-3 border-b border-border">
          {!sidebarCollapsed && (
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 bg-electric-blue rounded-lg flex items-center justify-center">
                <span className="text-background font-bold text-xs">⚡</span>
              </div>
              <div>
                <h2 className="text-xs font-semibold text-foreground">电力交易</h2>
                <p className="text-xs text-foreground-muted">v1.0</p>
              </div>
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className="p-1 rounded-md hover:bg-background-hover transition-colors text-foreground-secondary hover:text-foreground focus-ring"
            aria-label={sidebarCollapsed ? '展开侧边栏' : '折叠侧边栏'}
            aria-expanded={!sidebarCollapsed}
            type="button"
          >
            <svg
              className={`w-5 h-5 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav 
          ref={navRef}
          className="flex-1 px-1 py-3 space-y-1 overflow-y-auto scrollbar-electric"
        >
          {navigation.map((section) => (
            <div key={section.name} className="space-y-1">
              {!sidebarCollapsed && (
                <h3 className="px-2 py-1 text-xs font-semibold text-foreground-muted uppercase tracking-wider">
                  {section.name}
                </h3>
              )}
              {section.items.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`group flex items-center px-2 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    isActive(item.href)
                      ? 'bg-electric-blue/20 text-electric-blue border-r-2 border-electric-blue'
                      : 'text-foreground-secondary hover:bg-background-hover hover:text-foreground'
                  }`}
                  title={sidebarCollapsed ? item.name : undefined}
                  onClick={saveCurrentScrollPosition}
                >
                  <span className="flex-shrink-0 w-4 h-4 text-center text-xs">
                    {item.icon}
                  </span>
                  {!sidebarCollapsed && (
                    <span className="ml-2 truncate">{item.name}</span>
                  )}
                  {isActive(item.href) && (
                    <div className="ml-auto w-1.5 h-1.5 bg-electric-blue rounded-full"></div>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-border">
          {!sidebarCollapsed ? (
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-accent rounded-full flex items-center justify-center">
                <span className="text-background text-xs font-medium">U</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground truncate">用户</p>
                <p className="text-xs text-foreground-muted truncate">在线</p>
              </div>
              <button className="flex-shrink-0 p-1 rounded-md hover:bg-background-hover transition-colors">
                <svg className="w-3 h-3 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="flex justify-center">
              <button className="p-1.5 rounded-md hover:bg-background-hover transition-colors" title="用户菜单">
                <div className="w-5 h-5 bg-accent rounded-full flex items-center justify-center">
                  <span className="text-background text-xs font-medium">U</span>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>

    {/* Mobile Drawer Sidebar */}
    <div className={`md:hidden fixed inset-0 z-40 ${mobileSidebarOpen ? '' : 'pointer-events-none'}`}>
      {/* Overlay */}
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity ${mobileSidebarOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => setMobileSidebarOpen(false)}
      />
      {/* Drawer */}
      <div className={`absolute top-16 left-0 bottom-0 w-64 bg-background-secondary border-r border-border text-foreground transform transition-transform duration-300 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Drawer Header */}
          <div className="flex items-center justify-between p-3 border-b border-border">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 bg-electric-blue rounded-lg flex items-center justify-center">
                <span className="text-background font-bold text-xs">⚡</span>
              </div>
              <div>
                <h2 className="text-xs font-semibold text-foreground">电力交易</h2>
                <p className="text-xs text-foreground-muted">v1.0</p>
              </div>
            </div>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1 rounded-md hover:bg-background-hover transition-colors text-foreground-secondary hover:text-foreground"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {/* Drawer nav */}
          <nav ref={navRef} className="flex-1 px-1 py-3 space-y-1 overflow-y-auto scrollbar-electric">
            {navigation.map((section) => (
              <div key={section.name} className="space-y-1">
                <h3 className="px-2 py-1 text-xs font-semibold text-foreground-muted uppercase tracking-wider">{section.name}</h3>
                {section.items.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`group flex items-center px-2 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      isActive(item.href)
                        ? 'bg-electric-blue/20 text-electric-blue border-r-2 border-electric-blue'
                        : 'text-foreground-secondary hover:bg-background-hover hover:text-foreground'
                    }`}
                    onClick={() => setMobileSidebarOpen(false)}
                  >
                    <span className="flex-shrink-0 w-4 h-4 text-center text-xs">{item.icon}</span>
                    <span className="ml-2 truncate">{item.name}</span>
                    {isActive(item.href) && <div className="ml-auto w-1.5 h-1.5 bg-electric-blue rounded-full" />}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </div>
      </div>
    </div>
    </>
  )
}

export default Sidebar
