'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
// import { WritePermission } from '@/components/auth/PermissionGate' // Unused import
import DataStatistics from '@/components/data/DataStatistics'
import MarketDataViewer from '@/components/data/MarketDataViewer'
import UnitDataViewer from '@/components/data/UnitDataViewer'
import { PriceTrendChart, UnitStatusChart } from '@/components/charts'
import { PriceHistoryData, UnitStatusData } from '@/types'
// import { Database } from 'lucide-react'

export default function DataPage() {
  const [chartData, setChartData] = useState<PriceHistoryData[]>([])
  const [unitStatusData, setUnitStatusData] = useState<UnitStatusData[]>([])

  // 获取图表数据
  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const { getFullApiUrl } = await import('@/utils/api-helper')
        const response = await fetch(getFullApiUrl('/api/data/market-prices?granularity=hourly'))
        if (response.ok) {
          const data = await response.json()
          setChartData(data.data.slice(0, 24)) // 最近24小时数据
        }
      } catch (_error) {
        console.error('获取市场数据失败:', _error)
      }
    }

    const fetchUnitData = async () => {
      try {
        const { getFullApiUrl } = await import('@/utils/api-helper')
        const response = await fetch(getFullApiUrl('/api/data/units'))
        if (response.ok) {
          const data = await response.json()
          // 统计机组状态
          const statusCount = data.data.reduce((acc: Record<string, number>, unit: { status: string }) => {
            acc[unit.status] = (acc[unit.status] || 0) + 1
            return acc
          }, {})

          const statusData = Object.entries(statusCount).map(([status, count]) => ({
            status: status as 'running' | 'standby' | 'maintenance',
            count: count as number,
            capacity: 0 // 默认值，实际应该从API获取
          }))

          setUnitStatusData(statusData)
        }
      } catch (_error) {
        console.error('获取机组数据失败:', _error)
      }
    }

    fetchChartData()
    fetchUnitData()
  }, [])

  return (
    <ProtectedRoute>
      <Layout>
      <div className="page-content">
        {/* 顶部工具条占位（无操作时可省略） */}

        <div className="page-section">
          <div className="space-y-spacing-xl">
            {/* 数据统计 */}
            <div className="fade-in-up">
            <DataStatistics />
            </div>

            {/* 图表展示 */}
            <div className="chart-grid chart-grid-2">
            <div className="card-electric interactive-hover fade-in-up">
              <div className="card-content-standard">
                <PriceTrendChart
                  data={chartData}
                  title="市场价格趋势"
                  height="300px"
                  showVolume={true}
                />
              </div>
            </div>

            <div className="card-electric interactive-hover fade-in-up" style={{ animationDelay: '0.1s' }}>
              <div className="card-content-standard">
                <UnitStatusChart
                  data={unitStatusData}
                  title="机组状态统计"
                  height="300px"
                  showCapacity={false}
                />
              </div>
            </div>
            </div>

            <div className="card-grid card-grid-2">
            {/* 市场数据 */}
            <div className="fade-in-up" style={{ animationDelay: '0.2s' }}>
              <MarketDataViewer />
            </div>

            {/* 机组数据 */}
            <div className="fade-in-up" style={{ animationDelay: '0.3s' }}>
              <UnitDataViewer />
            </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
    </ProtectedRoute>
  )
}
