'use client'

import { useState } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import BiddingForm from '@/components/trading/BiddingForm'
import OptimizationResult from '@/components/trading/OptimizationResult'
import BiddingHistoryTable from '@/components/trading/BiddingHistoryTable'
import StrategyTemplates from '@/components/trading/StrategyTemplates'
// import { TrendingUp } from 'lucide-react'

type TabType = 'bidding' | 'templates' | 'history'

export default function TradingPage() {
  const [activeTab, setActiveTab] = useState<TabType>('bidding')

  const tabs: Array<{ id: TabType; name: string; icon: string }> = [
    { id: 'bidding', name: '实时报价', icon: '💰' },
    { id: 'templates', name: '策略模板', icon: '📋' },
    { id: 'history', name: '历史记录', icon: '📜' }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 顶部工具条占位（无操作时可省略） */}

          {/* 标签页导航 */}
          <div className="page-section">
            <div className="card-electric p-spacing-md">
              <nav className="tabs-list">
                {tabs.map((tab, index) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`tab-item nav-item-content interactive-hover slide-in-left ${
                      activeTab === tab.id ? 'tab-active electric-glow' : 'tab-inactive'
                    }`}
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.name}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* 标签页内容 */}
          {activeTab === 'bidding' && (
            <div className="page-section">
              <div className="card-grid card-grid-2">
                {/* 报价表单 */}
                <div className="lg:col-span-1 fade-in-up">
                  <BiddingForm />
                </div>

                {/* 优化结果 */}
                <div className="lg:col-span-1 fade-in-up" style={{ animationDelay: '0.1s' }}>
                  <OptimizationResult />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="page-section">
              <div className="fade-in-up">
                <StrategyTemplates />
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="page-section">
              <div className="fade-in-up">
                <BiddingHistoryTable />
              </div>
            </div>
          )}
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
