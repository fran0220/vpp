'use client'

import { useState, useEffect } from 'react'
import { useGlobalWebSocket, useMarketData } from '@/contexts/GlobalWebSocketContext'
import { apiGet, API_ENDPOINTS } from '@/lib/api'

interface MarketData {
  realtimePrice: number
  priceChange: number
  unitStatus: string
  riskLevel: string
  riskScore: number
  alerts: Array<{
    id: number
    level: string
    message: string
    timestamp: string
  }>
  projectedProfit: number
  marketTrend: string
  lastUpdate: string
  additionalMetrics: {
    totalCapacity: number
    currentOutput: number
    efficiency: number
    dailyRevenue: number
    monthlyTarget: number
    achievementRate: number
  }
}

const RealtimeMarketSummary = () => {
  const [marketData, setMarketData] = useState<MarketData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 使用全局WebSocket
  const { isConnected, isReconnecting } = useGlobalWebSocket()
  const { data: realtimeMarketData, lastUpdate } = useMarketData()

  // 调试信息
  useEffect(() => {
    console.log('RealtimeMarketSummary 组件已挂载')
    console.log('WebSocket 状态:', { isConnected, isReconnecting })
  }, [isConnected, isReconnecting])

  useEffect(() => {
    console.log('WebSocket 连接状态变化:', { isConnected, isReconnecting })
  }, [isConnected, isReconnecting])

  const fetchMarketData = async () => {
    try {
      const data = await apiGet<MarketData>(API_ENDPOINTS.dashboard)
      setMarketData(data)
      setError(null)
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : '未知错误')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMarketData()
    // 每30秒刷新一次基础数据
    const interval = setInterval(fetchMarketData, 30000)
    return () => clearInterval(interval)
  }, [])

  // 当收到实时市场数据时，更新相关字段 - 移除 marketData 依赖避免无限循环
  useEffect(() => {
    if (realtimeMarketData) {
      setMarketData(prev => prev ? {
        ...prev,
        realtimePrice: realtimeMarketData.price,
        priceChange: parseFloat(realtimeMarketData.change.replace(/[+%]/g, '')),
        marketTrend: realtimeMarketData.trend,
        lastUpdate: realtimeMarketData.timestamp
      } : null)
    }
  }, [realtimeMarketData]) // 只依赖 realtimeMarketData，避免无限循环

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-status-success bg-status-success/15'
      case 'medium': return 'text-status-warning bg-status-warning/15'
      case 'high': return 'text-status-error bg-status-error/15'
      default: return 'text-foreground-muted bg-background-tertiary'
    }
  }

  const getUnitStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'text-status-success bg-status-success/15'
      case 'standby': return 'text-status-warning bg-status-warning/15'
      case 'maintenance': return 'text-status-error bg-status-error/15'
      default: return 'text-foreground-muted bg-background-tertiary'
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'rising': return '📈'
      case 'falling': return '📉'
      default: return '➡️'
    }
  }

  if (loading) {
    return (
      <div className="card-electric rounded-lg p-spacing-lg">
        <div className="animate-pulse">
          <div className="h-4 bg-background-tertiary rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-background-tertiary rounded"></div>
            <div className="h-3 bg-background-tertiary rounded w-5/6"></div>
            <div className="h-3 bg-background-tertiary rounded w-4/6"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
        <div className="text-center">
          <div className="text-status-error text-lg mb-2">⚠️</div>
          <h3 className="text-heading-3 text-foreground mb-spacing-sm">数据加载失败</h3>
          <p className="text-foreground-muted mb-spacing-md">{error}</p>
          <button
            onClick={fetchMarketData}
            className="btn-electric"
          >
            重新加载
          </button>
        </div>
      </div>
    )
  }

  if (!marketData) return null

  return (
    <div className="space-y-6">
      {/* WebSocket 连接状态指示器 */}
      <div className="flex items-center justify-between bg-background-card border border-border rounded-lg p-spacing-md shadow-card">
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${
            isConnected ? 'bg-status-success' : isReconnecting ? 'bg-status-warning' : 'bg-status-error'
          }`}></div>
          <span className="text-sm font-medium text-foreground">
            {isConnected ? '实时数据连接正常' : isReconnecting ? '正在重连...' : '连接已断开'}
          </span>
        </div>
        {lastUpdate && (
          <span className="text-xs text-foreground-muted">
            实时更新: {lastUpdate.toLocaleTimeString('zh-CN')}
          </span>
        )}
      </div>

      {/* 主要指标卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* 实时电价 */}
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground-muted">实时电价</p>
              <p className="text-2xl font-bold text-foreground">
                ¥{marketData.realtimePrice}
                <span className="text-sm text-foreground-muted ml-1">/MWh</span>
              </p>
              <div className="flex items-center mt-1">
                <span className={`text-sm ${marketData.priceChange >= 0 ? 'text-status-success' : 'text-status-error'}`}>
                  {marketData.priceChange >= 0 ? '+' : ''}{marketData.priceChange}%
                </span>
                <span className="ml-2">{getTrendIcon(marketData.marketTrend)}</span>
              </div>
            </div>
            <div className="text-3xl">💰</div>
          </div>
        </div>

        {/* 机组状态 */}
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground-muted">机组状态</p>
              <div className="mt-2">
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getUnitStatusColor(marketData.unitStatus)}`}>
                  {marketData.unitStatus === 'running' ? '运行中' : 
                   marketData.unitStatus === 'standby' ? '待机' : '维护中'}
                </span>
              </div>
              <p className="text-sm text-foreground-muted mt-1">
                出力: {marketData.additionalMetrics.currentOutput}MW
              </p>
            </div>
            <div className="text-3xl">⚙️</div>
          </div>
        </div>

        {/* 风险等级 */}
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground-muted">风险等级</p>
              <div className="mt-2">
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRiskLevelColor(marketData.riskLevel)}`}>
                  {marketData.riskLevel === 'low' ? '低风险' : 
                   marketData.riskLevel === 'medium' ? '中风险' : '高风险'}
                </span>
              </div>
              <p className="text-sm text-foreground-muted mt-1">
                风险分数: {marketData.riskScore}
              </p>
            </div>
            <div className="text-3xl">🛡️</div>
          </div>
        </div>

        {/* 预计收益 */}
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground-muted">预计收益</p>
              <p className="text-2xl font-bold text-foreground">
                ¥{marketData.projectedProfit.toLocaleString()}
              </p>
              <p className="text-sm text-foreground-muted mt-1">
                效率: {(marketData.additionalMetrics.efficiency * 100).toFixed(1)}%
              </p>
            </div>
            <div className="text-3xl">📊</div>
          </div>
        </div>
      </div>

      {/* 告警信息 */}
      {marketData.alerts.length > 0 && (
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <h3 className="text-heading-3 text-foreground mb-spacing-sm">实时告警</h3>
          <div className="space-y-3">
            {marketData.alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3 rounded-md border-l-4 ${
                  alert.level === 'error' ? 'bg-status-error/10 border-status-error/50' :
                  alert.level === 'warning' ? 'bg-status-warning/10 border-status-warning/50' :
                  'bg-status-info/10 border-status-info/50'
                }`}
              >
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <span className="text-lg">
                      {alert.level === 'error' ? '🚨' :
                       alert.level === 'warning' ? '⚠️' : 'ℹ️'}
                    </span>
                  </div>
                  <div className="ml-3 flex-1">
                    <p className={`text-sm font-medium ${
                      alert.level === 'error' ? 'text-status-error' :
                      alert.level === 'warning' ? 'text-status-warning' :
                      'text-status-info'
                    }`}>
                      {alert.message}
                    </p>
                    <p className="text-xs text-foreground-muted mt-1">
                      {new Date(alert.timestamp).toLocaleString('zh-CN')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 更新时间 */}
      <div className="text-center">
        <p className="text-sm text-foreground-muted">
          最后更新: {new Date(marketData.lastUpdate).toLocaleString('zh-CN')}
        </p>
      </div>
    </div>
  )
}

export default RealtimeMarketSummary
