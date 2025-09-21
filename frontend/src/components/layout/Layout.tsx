'use client'

import { ReactNode } from 'react'
import Header from './Header'
import Sidebar from './Sidebar'
import RiskAlerts from '@/components/common/RiskAlerts'
import NotificationCenter from '@/components/common/NotificationCenter'
import { useAppStore } from '@/store/appStore'

interface LayoutProps {
  children: ReactNode
}

const Layout = ({ children }: LayoutProps) => {
  const { sidebarCollapsed, globalLoading, loadingMessage } = useAppStore()

  return (
    <div className="min-h-screen bg-background transition-colors">
      {/* 全局加载遮罩 */}
      {globalLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-background-card rounded-lg p-6 flex items-center space-x-4 border border-border">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-electric-blue"></div>
            <span className="text-foreground">
              {loadingMessage || '加载中...'}
            </span>
          </div>
        </div>
      )}

      {/* Header */}
      <Header />

      <div className="flex pt-16">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Content */}
        <main className={`flex-1 overflow-hidden transition-all duration-300 ${
          sidebarCollapsed ? 'ml-12' : 'ml-36'
        }`}>
          <div className="h-full overflow-y-auto pr-4">
            {children}
          </div>
        </main>
      </div>

      {/* 风险告警组件 */}
      <RiskAlerts />

      {/* 通知中心 */}
      <NotificationCenter />
    </div>
  )
}

export default Layout
