'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// 统一动作区：页面内容顶部右侧工具条
import ModernRealtimeMarketSummary from '@/components/dashboard/ModernRealtimeMarketSummary'
import dynamic from 'next/dynamic'
const PriceTrendChart = dynamic(() => import('@/components/charts/PriceTrendChart'), { ssr: false })
const UnitStatusChart = dynamic(() => import('@/components/charts/UnitStatusChart'), { ssr: false })
const RevenueChart = dynamic(() => import('@/components/charts/RevenueChart'), { ssr: false })
import { useGlobalWebSocket, useMarketData } from '@/contexts/GlobalWebSocketContext'
import { PriceHistoryData, UnitStatusData, RevenueData } from '@/types'
import { RefreshCw, Settings } from 'lucide-react'
import Button from '@/components/ui/button'
// 移除shadcn/ui Button组件导入

function DashboardContent() {
  const [priceHistory, setPriceHistory] = useState<PriceHistoryData[]>([])
  const [unitStatusData, setUnitStatusData] = useState<UnitStatusData[]>([])
  const [revenueData, setRevenueData] = useState<RevenueData[]>([])
  const [_lastRefresh, setLastRefresh] = useState<Date>(new Date())

  // 使用全局 WebSocket
  const { isReconnecting } = useGlobalWebSocket()
  const { data: marketData, lastUpdate: _lastUpdate } = useMarketData()

  // 模拟价格历史数据
  useEffect(() => {
    const generatePriceHistory = () => {
      const history = []
      const now = new Date()
      for (let i = 23; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 60 * 60 * 1000)
        history.push({
          timestamp: time.toISOString(),
          price: 800 + Math.sin(i * 0.5) * 100 + Math.random() * 50,
          volume: 1000 + Math.random() * 500
        })
      }
      return history
    }

    setPriceHistory(generatePriceHistory())
  }, [])

  // 当收到实时市场数据时，更新价格历史
  useEffect(() => {
    if (marketData) {
      setPriceHistory(prev => {
        const newHistory = [...prev, {
          timestamp: marketData.timestamp,
          price: marketData.price,
          volume: marketData.volume
        }].slice(-24) // 保持最近24小时数据
        return newHistory
      })
    }
  }, [marketData])

  // 模拟机组状态数据
  useEffect(() => {
    setUnitStatusData([
      { status: 'running', count: 8, capacity: 2400 },
      { status: 'standby', count: 3, capacity: 900 },
      { status: 'maintenance', count: 1, capacity: 300 }
    ])
  }, [])

  // 模拟收益数据
  useEffect(() => {
    const generateRevenueData = () => {
      const data = []
      const now = new Date()
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
        data.push({
          period: date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
          revenue: 80000 + Math.random() * 40000,
          cost: 30000 + Math.random() * 20000,
          target: 100000
        })
      }
      return data
    }

    setRevenueData(generateRevenueData())
  }, [])

  // 手动刷新数据
  const handleRefresh = () => {
    setLastRefresh(new Date())
    // 这里可以添加具体的数据刷新逻辑
    console.log('刷新仪表盘数据...')
  }

  // 页面操作按钮
  const pageActions = (
    <div className="flex-start gap-spacing-sm">
      <Button variant="ghost" size="sm" onClick={handleRefresh} loading={isReconnecting}>
        <RefreshCw className="w-4 h-4 mr-2" /> 刷新
      </Button>
      <Button size="sm" onClick={() => console.log('打开设置')}>
        <Settings className="w-4 h-4 mr-2" /> 设置
      </Button>
    </div>
  )

  return (
    <div className="page-content">
      {/* 顶部工具条（右对齐） */}
      <div className="flex justify-end mb-spacing-lg">
        {pageActions}
      </div>

      {/* 实时市场概览 */}
      <div className="page-section">
        <ModernRealtimeMarketSummary />
      </div>

      {/* 图表展示区域 */}
      <div className="page-section">
        <div className="card-grid card-grid-2">
        {/* 价格趋势图 */}
        <div className="lg:col-span-2 card-electric interactive-hover fade-in-up">
          <div className="card-content-standard">
            <PriceTrendChart
              data={priceHistory}
              title="24小时电价趋势"
              height="350px"
              showVolume={true}
            />
          </div>
        </div>

        {/* 机组状态分布 */}
        <div className="card-electric interactive-hover fade-in-up delay-100">
          <div className="card-content-standard">
            <UnitStatusChart
              data={unitStatusData}
              title="机组状态分布"
              height="300px"
              showCapacity={false}
            />
          </div>
        </div>

        {/* 收益分析 */}
        <div className="card-electric interactive-hover fade-in-up delay-200">
          <div className="card-content-standard">
            <RevenueChart
              data={revenueData}
              title="近7日收益分析"
              height="300px"
              showProfit={true}
              showTarget={true}
            />
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <DashboardContent />
      </Layout>
    </ProtectedRoute>
  )
}
