'use client'

import { useState, useEffect, useCallback } from 'react'
// import { useMarketData, useWebSocketStatus } from '@/hooks/useWebSocket' // 避免与仪表盘WebSocket冲突
import DataExportModal from './DataExportModal'

interface MarketPrice {
  timestamp: string
  price: number
  volume: number
  type: string
}

const MarketDataViewer = () => {
  const [marketData, setMarketData] = useState<MarketPrice[]>([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  })
  const [granularity, setGranularity] = useState('hourly')

  // 数据页面不使用WebSocket，避免与仪表盘冲突
  // const { marketData: realtimeMarketData, lastUpdate: _lastUpdate } = useMarketData()
  // const { isConnected } = useWebSocketStatus()
  const realtimeMarketData = null
  const _lastUpdate = null
  const isConnected = false
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  const fetchMarketData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        start_date: dateRange.startDate,
        end_date: dateRange.endDate,
        granularity: granularity
      })

      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl(`/api/data/market-prices?${params}`))
      if (response.ok) {
        const data = await response.json()
        setMarketData(data.data.slice(0, 20)) // 只显示前20条数据
      }
    } catch (_error) {
      console.error('获取市场数据失败:', _error)
    } finally {
      setLoading(false)
    }
  }, [dateRange, granularity])

  useEffect(() => {
    fetchMarketData()
  }, [fetchMarketData])

  // 当收到实时市场数据时，添加到列表顶部
  // 注意：由于WebSocket已禁用，此useEffect不会执行
  useEffect(() => {
    // realtimeMarketData 始终为 null，此代码块不会执行
    // if (realtimeMarketData && granularity === 'hourly') {
    //   const newDataPoint: MarketPrice = {
    //     timestamp: realtimeMarketData.timestamp,
    //     price: realtimeMarketData.price,
    //     volume: realtimeMarketData.volume,
    //     type: '实时电价'
    //   }

    //   setMarketData(prev => {
    //     // 避免重复添加相同时间戳的数据
    //     const filtered = prev.filter(item =>
    //       new Date(item.timestamp).getTime() !== new Date(newDataPoint.timestamp).getTime()
    //     )
    //     return [newDataPoint, ...filtered].slice(0, 20) // 保持最多20条数据
    //   })
    // }
  }, [realtimeMarketData, granularity])

  const handleExport = () => {
    setIsExportModalOpen(true)
  }

  return (
    <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
      <div className="flex items-center justify-between mb-spacing-lg">
        <div className="flex items-center space-x-4">
          <h2 className="text-heading-3 text-foreground">市场数据</h2>
          {isConnected && (
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-status-success rounded-full animate-pulse"></div>
              <span className="text-xs text-status-success">实时更新</span>
            </div>
          )}
        </div>
        <button
          onClick={handleExport}
          className="btn-semantic-primary button-sm"
        >
          📤 导出
        </button>
      </div>

      {/* 筛选器 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-body-small text-foreground mb-spacing-xs">开始日期</label>
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
            className="w-full px-3 py-2 border border-border rounded-md bg-background-card text-foreground placeholder:text-foreground-muted focus-ring"
          />
        </div>
        <div>
          <label className="block text-body-small text-foreground mb-spacing-xs">结束日期</label>
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
            className="w-full px-3 py-2 border border-border rounded-md bg-background-card text-foreground placeholder:text-foreground-muted focus-ring"
          />
        </div>
        <div>
          <label className="block text-body-small text-foreground mb-spacing-xs">数据粒度</label>
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value)}
            className="select-base"
          >
            <option value="hourly">小时</option>
            <option value="daily">日</option>
            <option value="monthly">月</option>
          </select>
        </div>
      </div>

      {/* 数据表格 */}
      {loading ? (
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-background-tertiary rounded"></div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-background-tertiary">
              <tr>
                <th className="px-6 py-3 text-left text-caption font-medium text-foreground-muted uppercase tracking-wider">
                  时间
                </th>
                <th className="px-6 py-3 text-left text-caption font-medium text-foreground-muted uppercase tracking-wider">
                  价格 (元/MWh)
                </th>
                <th className="px-6 py-3 text-left text-caption font-medium text-foreground-muted uppercase tracking-wider">
                  交易量 (MW)
                </th>
                <th className="px-6 py-3 text-left text-caption font-medium text-foreground-muted uppercase tracking-wider">
                  类型
                </th>
              </tr>
            </thead>
            <tbody className="bg-background-card divide-y divide-border">
              {marketData.map((item, _index) => (
                <tr key={_index} className="hover:bg-background-hover">
                  <td className="px-6 py-4 whitespace-nowrap text-body text-foreground">
                    {new Date(item.timestamp).toLocaleString('zh-CN')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-body text-foreground">
                    ¥{item.price.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-body text-foreground">
                    {item.volume.toFixed(1)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      item.type === '实时电价' ? 'bg-status-success/15 text-status-success' : 'bg-electric-blue/15 text-electric-blue'
                    }`}>
                      {item.type}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {marketData.length === 0 && !loading && (
        <div className="text-center py-spacing-lg">
          <div className="text-foreground-muted text-4xl mb-spacing-sm">📈</div>
          <p className="text-foreground-muted">暂无市场数据</p>
        </div>
      )}

      {/* 数据导出模态框 */}
      <DataExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        data={marketData as unknown as Record<string, string | number | boolean | null>[]}
        title="导出市场数据"
        defaultFilename="market_data"
      />
    </div>
  )
}

export default MarketDataViewer
