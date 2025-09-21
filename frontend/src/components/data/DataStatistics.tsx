'use client'

import { useState, useEffect } from 'react'

interface DataStats {
  overview: {
    totalRecords: number
    todayRecords: number
    dataSize: string
    lastUpdate: string
  }
  dataTypes: {
    marketPrices: {
      count: number
      latestUpdate: string
      coverage: string
    }
    unitData: {
      count: number
      latestUpdate: string
      coverage: string
    }
    tradingRecords: {
      count: number
      latestUpdate: string
      coverage: string
    }
    settlementData: {
      count: number
      latestUpdate: string
      coverage: string
    }
  }
  quality: {
    completeness: number
    accuracy: number
    timeliness: number
    consistency: number
  }
  performance: {
    avgQueryTime: string
    cacheHitRate: string
    throughput: string
    availability: string
  }
}

const DataStatistics = () => {
  const [stats, setStats] = useState<DataStats | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchStatistics = async () => {
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl('/api/data/statistics'))
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (_error) {
      console.error('获取统计数据失败:', _error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatistics()
    // 每分钟刷新一次统计数据
    const interval = setInterval(fetchStatistics, 60000)
    return () => clearInterval(interval)
  }, [])

  const getQualityColor = (value: number) => {
    if (value >= 0.95) return 'text-status-success'
    if (value >= 0.9) return 'text-status-warning'
    return 'text-status-error'
  }

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`
  }

  if (loading) {
    return (
      <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
        <h2 className="text-heading-3 text-foreground mb-spacing-md">数据统计</h2>
        <div className="animate-pulse grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-background-tertiary rounded"></div>
          ))}
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
        <h2 className="text-heading-3 text-foreground mb-spacing-md">数据统计</h2>
        <div className="text-center py-spacing-xl">
          <div className="text-status-error text-lg mb-2">⚠️</div>
          <p className="text-foreground-muted">数据统计加载失败</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
      <div className="flex items-center justify-between mb-spacing-md">
        <h2 className="text-heading-3 text-foreground">数据统计</h2>
        <button
          onClick={fetchStatistics}
          className="text-electric-blue hover:text-electric-cyan text-sm"
        >
          🔄 刷新
        </button>
      </div>

      {/* 总体概览 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-spacing-lg">
        <div className="bg-background-tertiary border border-border rounded-lg p-spacing-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-foreground-muted">总记录数</div>
              <div className="text-2xl font-bold text-electric-blue">
                {stats.overview.totalRecords.toLocaleString()}
              </div>
            </div>
            <div className="text-electric-blue text-2xl">📊</div>
          </div>
        </div>

        <div className="bg-background-tertiary border border-border rounded-lg p-spacing-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-foreground-muted">今日新增</div>
              <div className="text-2xl font-bold text-electric-green">
                {stats.overview.todayRecords.toLocaleString()}
              </div>
            </div>
            <div className="text-electric-green text-2xl">📈</div>
          </div>
        </div>

        <div className="bg-background-tertiary border border-border rounded-lg p-spacing-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-foreground-muted">数据大小</div>
              <div className="text-2xl font-bold text-electric-purple">
                {stats.overview.dataSize}
              </div>
            </div>
            <div className="text-electric-purple text-2xl">💾</div>
          </div>
        </div>

        <div className="bg-background-tertiary border border-border rounded-lg p-spacing-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-foreground-muted">可用性</div>
              <div className="text-2xl font-bold text-electric-orange">
                {stats.performance.availability}
              </div>
            </div>
            <div className="text-electric-orange text-2xl">⚡</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 数据类型统计 */}
        <div>
          <h3 className="text-body font-medium text-foreground mb-spacing-sm">数据类型统计</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-spacing-sm bg-background-tertiary rounded-lg">
              <div>
                <div className="font-medium text-sm">市场价格数据</div>
                <div className="text-xs text-foreground-muted">
                  覆盖率: {stats.dataTypes.marketPrices.coverage}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-lg">
                  {stats.dataTypes.marketPrices.count.toLocaleString()}
                </div>
                <div className="text-xs text-foreground-muted">
                  {new Date(stats.dataTypes.marketPrices.latestUpdate).toLocaleString('zh-CN')}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-spacing-sm bg-background-tertiary rounded-lg">
              <div>
                <div className="font-medium text-sm">机组数据</div>
                <div className="text-xs text-foreground-muted">
                  覆盖率: {stats.dataTypes.unitData.coverage}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-lg">
                  {stats.dataTypes.unitData.count.toLocaleString()}
                </div>
                <div className="text-xs text-foreground-muted">
                  {new Date(stats.dataTypes.unitData.latestUpdate).toLocaleString('zh-CN')}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-spacing-sm bg-background-tertiary rounded-lg">
              <div>
                <div className="font-medium text-sm">交易记录</div>
                <div className="text-xs text-foreground-muted">
                  覆盖率: {stats.dataTypes.tradingRecords.coverage}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-lg">
                  {stats.dataTypes.tradingRecords.count.toLocaleString()}
                </div>
                <div className="text-xs text-foreground-muted">
                  {new Date(stats.dataTypes.tradingRecords.latestUpdate).toLocaleString('zh-CN')}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-spacing-sm bg-background-tertiary rounded-lg">
              <div>
                <div className="font-medium text-sm">结算数据</div>
                <div className="text-xs text-foreground-muted">
                  覆盖率: {stats.dataTypes.settlementData.coverage}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-lg">
                  {stats.dataTypes.settlementData.count.toLocaleString()}
                </div>
                <div className="text-xs text-foreground-muted">
                  {new Date(stats.dataTypes.settlementData.latestUpdate).toLocaleString('zh-CN')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 数据质量和性能 */}
        <div className="space-y-6">
          {/* 数据质量 */}
          <div>
            <h3 className="text-body font-medium text-foreground mb-spacing-sm">数据质量</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground-muted">完整性</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-background-tertiary rounded-full h-2">
                    <div 
                      className="bg-electric-blue h-2 rounded-full" 
                      style={{ width: `${stats.quality.completeness * 100}%` }}
                    ></div>
                  </div>
                  <span className={`text-sm font-medium ${getQualityColor(stats.quality.completeness)}`}>
                    {formatPercentage(stats.quality.completeness)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground-muted">准确性</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-background-tertiary rounded-full h-2">
                    <div 
                      className="bg-electric-green h-2 rounded-full" 
                      style={{ width: `${stats.quality.accuracy * 100}%` }}
                    ></div>
                  </div>
                  <span className={`text-sm font-medium ${getQualityColor(stats.quality.accuracy)}`}>
                    {formatPercentage(stats.quality.accuracy)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground-muted">及时性</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-background-tertiary rounded-full h-2">
                    <div 
                      className="bg-status-warning h-2 rounded-full" 
                      style={{ width: `${stats.quality.timeliness * 100}%` }}
                    ></div>
                  </div>
                  <span className={`text-sm font-medium ${getQualityColor(stats.quality.timeliness)}`}>
                    {formatPercentage(stats.quality.timeliness)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground-muted">一致性</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-background-tertiary rounded-full h-2">
                    <div 
                      className="bg-electric-purple h-2 rounded-full" 
                      style={{ width: `${stats.quality.consistency * 100}%` }}
                    ></div>
                  </div>
                  <span className={`text-sm font-medium ${getQualityColor(stats.quality.consistency)}`}>
                    {formatPercentage(stats.quality.consistency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 性能指标 */}
          <div>
            <h3 className="text-body font-medium text-foreground mb-spacing-sm">性能指标</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-background-tertiary border border-border rounded-lg p-spacing-sm">
                <div className="text-xs font-medium text-foreground-muted">平均查询时间</div>
                <div className="text-lg font-bold text-foreground">
                  {stats.performance.avgQueryTime}
                </div>
              </div>
              <div className="bg-background-tertiary border border-border rounded-lg p-spacing-sm">
                <div className="text-xs font-medium text-foreground-muted">缓存命中率</div>
                <div className="text-lg font-bold text-foreground">
                  {stats.performance.cacheHitRate}
                </div>
              </div>
              <div className="bg-background-tertiary border border-border rounded-lg p-spacing-sm">
                <div className="text-xs font-medium text-foreground-muted">吞吐量</div>
                <div className="text-lg font-bold text-foreground">
                  {stats.performance.throughput}
                </div>
              </div>
              <div className="bg-background-tertiary border border-border rounded-lg p-spacing-sm">
                <div className="text-xs font-medium text-foreground-muted">可用性</div>
                <div className="text-lg font-bold text-foreground">
                  {stats.performance.availability}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 最后更新时间 */}
      <div className="mt-spacing-md text-center">
        <p className="text-sm text-foreground-muted">
          最后更新: {new Date(stats.overview.lastUpdate).toLocaleString('zh-CN')}
        </p>
      </div>
    </div>
  )
}

export default DataStatistics
