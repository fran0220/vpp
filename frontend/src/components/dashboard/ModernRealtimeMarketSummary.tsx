'use client'

import { useState, useEffect } from 'react'
import { useGlobalWebSocket, useMarketData } from '@/contexts/GlobalWebSocketContext'
import { apiGet, API_ENDPOINTS } from '@/lib/api'
import { MetricCard } from '@/components/shared'
import Skeleton from '@/components/shared/Skeleton'
import { Zap, Activity, Shield, TrendingUp, TrendingDown, AlertTriangle, CheckCircle } from 'lucide-react'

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

const ModernRealtimeMarketSummary = () => {
  const [marketData, setMarketData] = useState<MarketData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 使用全局WebSocket
  const { isConnected, isReconnecting } = useGlobalWebSocket()
  const { data: realtimeMarketData, lastUpdate } = useMarketData()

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

  // 当收到实时市场数据时，更新相关字段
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
  }, [realtimeMarketData])

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'rising': return TrendingUp
      case 'falling': return TrendingDown
      default: return Activity
    }
  }

  if (loading) {
    return (
      <div className="page-section">
        <div className="card-electric p-spacing-md mb-spacing-lg">
          <div className="flex-between">
            <div className="flex-start gap-3">
              <div className="w-3 h-3 rounded-full bg-foreground-muted animate-pulse" />
              <Skeleton width={120} height={16} />
            </div>
            <Skeleton width={100} height={12} />
          </div>
        </div>
        <div className="card-grid card-grid-4 mb-spacing-xl">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="card-electric p-spacing-lg">
              <Skeleton width={120} height={14} className="mb-3" />
              <Skeleton width={180} height={28} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card-electric p-spacing-xl">
        <div className="text-center">
          <div className="w-16 h-16 bg-electric-red/20 rounded-full flex-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-electric-red" />
          </div>
          <h3 className="text-heading-4 text-foreground mb-2">数据加载失败</h3>
          <p className="text-foreground-muted mb-4">{error}</p>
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

  const _TrendIcon = getTrendIcon(marketData.marketTrend)

  return (
    <div className="page-section">
      {/* WebSocket 连接状态指示器 */}
      <div className="card-electric p-spacing-md mb-spacing-lg">
        <div className="flex-between">
          <div className="flex-start gap-3">
            <div className={`w-3 h-3 rounded-full ${
              isConnected ? 'bg-electric-green electric-pulse' : 
              isReconnecting ? 'bg-electric-orange animate-pulse' : 'bg-electric-red'
            }`}></div>
            <span className="text-body-small font-medium text-foreground">
              {isConnected ? '实时数据连接正常' : isReconnecting ? '正在重连...' : '连接已断开'}
            </span>
          </div>
          {lastUpdate && (
            <span className="text-caption text-foreground-muted">
              实时更新: {lastUpdate.toLocaleTimeString('zh-CN')}
            </span>
          )}
        </div>
      </div>

      {/* 主要指标卡片 */}
      <div className="card-grid card-grid-4 mb-spacing-xl">
        {/* 实时电价 */}
        <MetricCard
          title="实时电价"
          value={`¥${marketData.realtimePrice}`}
          suffix="/MWh"
          icon={Zap}
          color="blue"
          trend={{
            value: Math.abs(marketData.priceChange),
            label: marketData.marketTrend === 'rising' ? '上涨' : marketData.marketTrend === 'falling' ? '下跌' : '平稳',
            direction: marketData.priceChange > 0 ? 'up' : marketData.priceChange < 0 ? 'down' : 'neutral'
          }}
        />

        {/* 机组状态 */}
        <MetricCard
          title="机组状态"
          value={`${marketData.additionalMetrics.currentOutput}MW`}
          icon={Activity}
          color="green"
          description="当前出力"
        />

        {/* 风险等级 */}
        <MetricCard
          title="风险等级"
          value={marketData.riskScore}
          icon={Shield}
          color={marketData.riskLevel === 'low' ? 'green' : marketData.riskLevel === 'medium' ? 'orange' : 'red'}
          description={`${marketData.riskLevel === 'low' ? '低风险' : marketData.riskLevel === 'medium' ? '中风险' : '高风险'}`}
        />

        {/* 预计收益 */}
        <MetricCard
          title="预计收益"
          value={`¥${marketData.projectedProfit.toLocaleString()}`}
          icon={TrendingUp}
          color="purple"
          description={`效率: ${(marketData.additionalMetrics.efficiency * 100).toFixed(1)}%`}
        />
      </div>

      {/* 告警信息 */}
      {marketData.alerts.length > 0 && (
        <div className="card-electric p-spacing-lg mb-spacing-lg">
          <h3 className="text-heading-4 text-foreground mb-4 flex-start gap-2">
            <AlertTriangle className="w-5 h-5 text-electric-orange" />
            实时告警
          </h3>
          <div className="space-y-3">
            {marketData.alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-spacing-md rounded-lg border-l-4 ${
                  alert.level === 'error' ? 'bg-electric-red/10 border-electric-red' :
                  alert.level === 'warning' ? 'bg-electric-orange/10 border-electric-orange' :
                  'bg-electric-blue/10 border-electric-blue'
                }`}
              >
                <div className="flex-start gap-3">
                  <div className="flex-center">
                    {alert.level === 'error' ? (
                      <AlertTriangle className="w-5 h-5 text-electric-red" />
                    ) : alert.level === 'warning' ? (
                      <AlertTriangle className="w-5 h-5 text-electric-orange" />
                    ) : (
                      <CheckCircle className="w-5 h-5 text-electric-blue" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className={`text-body-small font-medium ${
                      alert.level === 'error' ? 'text-electric-red' :
                      alert.level === 'warning' ? 'text-electric-orange' :
                      'text-electric-blue'
                    }`}>
                      {alert.message}
                    </p>
                    <p className="text-caption text-foreground-muted mt-1">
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
        <p className="text-caption text-foreground-muted">
          最后更新: {new Date(marketData.lastUpdate).toLocaleString('zh-CN')}
        </p>
      </div>
    </div>
  )
}

export default ModernRealtimeMarketSummary
