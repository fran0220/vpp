'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// 移除shadcn/ui组件导入，使用标准CSS类
// PageHeader 已移除
import PriceTrendChart from '@/components/charts/PriceTrendChart'
import { useMarketData } from '@/contexts/GlobalWebSocketContext'
import { apiGet } from '@/lib/api'
import { TrendingUp, TrendingDown, BarChart3, PieChart, Activity, AlertTriangle } from 'lucide-react'

interface MarketStats {
  currentPrice: number
  priceChange: number
  volume: number
  volatility: 'low' | 'medium' | 'high'
  trend: 'rising' | 'falling' | 'stable'
}

interface TrendData {
  timestamp: string
  price: number
  volume: number
  hour: number
}

interface MarketAnalysis {
  priceAnalysis: {
    avgPrice: number
    maxPrice: number
    minPrice: number
    priceRange: number
    volatilityIndex: number
  }
  volumeAnalysis: {
    totalVolume: number
    avgVolume: number
    peakHours: number[]
    offPeakHours: number[]
  }
  riskMetrics: {
    var95: number
    maxDrawdown: number
    sharpeRatio: number
    correlationIndex: number
  }
}

function MarketAnalysisContent() {
  const [activeTab, setActiveTab] = useState('overview')
  const [timeRange, setTimeRange] = useState('24h')
  const [marketStats, setMarketStats] = useState<MarketStats | null>(null)
  const [trendData, setTrendData] = useState<TrendData[]>([])
  const [analysis, setAnalysis] = useState<MarketAnalysis | null>(null)
  const [loading, setLoading] = useState(true)

  const { data: realtimeData } = useMarketData()

  // 加载市场数据
  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        setLoading(true)
        
        // 获取市场趋势数据
        const hours = timeRange === '24h' ? 24 : timeRange === '7d' ? 168 : 720
        const trendResponse = await apiGet<{
          data: TrendData[]
          summary: {
            avgPrice: number
            maxPrice: number
            minPrice: number
            totalVolume: number
            priceVolatility: number
          }
        }>('/api/dashboard/market-trend', { hours: hours.toString() })

        setTrendData(trendResponse.data)

        // 生成市场分析数据
        const prices = trendResponse.data.map(d => d.price)
        const volumes = trendResponse.data.map(d => d.volume)
        
        const marketAnalysis: MarketAnalysis = {
          priceAnalysis: {
            avgPrice: trendResponse.summary.avgPrice,
            maxPrice: trendResponse.summary.maxPrice,
            minPrice: trendResponse.summary.minPrice,
            priceRange: trendResponse.summary.maxPrice - trendResponse.summary.minPrice,
            volatilityIndex: trendResponse.summary.priceVolatility
          },
          volumeAnalysis: {
            totalVolume: trendResponse.summary.totalVolume,
            avgVolume: volumes.reduce((a, b) => a + b, 0) / volumes.length,
            peakHours: [9, 10, 11, 14, 15, 16, 19, 20], // 模拟峰时
            offPeakHours: [0, 1, 2, 3, 4, 5, 22, 23] // 模拟谷时
          },
          riskMetrics: {
            var95: calculateVaR(prices, 0.95),
            maxDrawdown: calculateMaxDrawdown(prices),
            sharpeRatio: calculateSharpeRatio(prices),
            correlationIndex: Math.random() * 0.8 + 0.1 // 模拟相关性指数
          }
        }

        setAnalysis(marketAnalysis)

        // 设置当前市场统计
        const currentPrice = trendResponse.data[trendResponse.data.length - 1]?.price || 0
        const previousPrice = trendResponse.data[trendResponse.data.length - 2]?.price || currentPrice
        const priceChange = ((currentPrice - previousPrice) / previousPrice) * 100

        setMarketStats({
          currentPrice,
          priceChange,
          volume: trendResponse.data[trendResponse.data.length - 1]?.volume || 0,
          volatility: trendResponse.summary.priceVolatility > 0.1 ? 'high' : 
                     trendResponse.summary.priceVolatility > 0.05 ? 'medium' : 'low',
          trend: priceChange > 0.5 ? 'rising' : priceChange < -0.5 ? 'falling' : 'stable'
        })

      } catch (error) {
        console.error('加载市场数据失败:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchMarketData()
  }, [timeRange])

  // 更新实时数据
  useEffect(() => {
    if (realtimeData) {
      setMarketStats(prev => prev ? {
        ...prev,
        currentPrice: realtimeData.price,
        priceChange: parseFloat(realtimeData.change.replace('%', '').replace('+', '')),
        volume: realtimeData.volume,
        trend: realtimeData.trend,
        volatility: realtimeData.volatility
      } : null)
    }
  }, [realtimeData])

  // 计算VaR (Value at Risk)
  function calculateVaR(prices: number[], confidence: number): number {
    const returns = []
    for (let i = 1; i < prices.length; i++) {
      returns.push((prices[i] - prices[i-1]) / prices[i-1])
    }
    returns.sort((a, b) => a - b)
    const index = Math.floor((1 - confidence) * returns.length)
    return Math.abs(returns[index] || 0) * 100
  }

  // 计算最大回撤
  function calculateMaxDrawdown(prices: number[]): number {
    let maxDrawdown = 0
    let peak = prices[0]
    
    for (let i = 1; i < prices.length; i++) {
      if (prices[i] > peak) {
        peak = prices[i]
      }
      const drawdown = (peak - prices[i]) / peak
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown
      }
    }
    
    return maxDrawdown * 100
  }

  // 计算夏普比率
  function calculateSharpeRatio(prices: number[]): number {
    const returns = []
    for (let i = 1; i < prices.length; i++) {
      returns.push((prices[i] - prices[i-1]) / prices[i-1])
    }
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length
    const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - avgReturn, 2), 0) / returns.length
    const stdDev = Math.sqrt(variance)
    return stdDev === 0 ? 0 : (avgReturn / stdDev) * Math.sqrt(252) // 年化
  }

  const getVolatilityColor = (volatility: string) => {
    switch (volatility) {
      case 'high': return 'text-status-error'
      case 'medium': return 'text-status-warning'
      case 'low': return 'text-status-success'
      default: return 'text-foreground-muted'
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'rising': return <TrendingUp className="h-4 w-4 text-status-success" />
      case 'falling': return <TrendingDown className="h-4 w-4 text-status-error" />
      default: return <Activity className="h-4 w-4 text-foreground-muted" />
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        {/* 顶部工具条占位 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card-electric p-6">
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="page-content">
      <div className="flex justify-end mb-spacing-lg">
        <div className="flex items-center gap-spacing-sm">
          <button className="btn-ghost-electric button-sm">导出报告</button>
        </div>
      </div>

      {/* 时间范围选择 */}
      <div className="page-section">
        <div className="flex justify-between items-center">
          <div className="flex space-x-2">
            {[
              { key: '24h', label: '24小时' },
              { key: '7d', label: '7天' },
              { key: '30d', label: '30天' }
            ].map(({ key, label }) => (
              <button
                key={key}
                className={`button-sm ${
                  timeRange === key ? 'btn-electric' : 'btn-ghost-electric'
                }`}
                onClick={() => setTimeRange(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <button className="btn-ghost-electric button-sm">
            导出报告
          </button>
        </div>
      </div>

      {/* 关键指标卡片 */}
      {marketStats && (
        <div className="page-section">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card-electric card-content-standard">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground-secondary">当前电价</p>
                <p className="text-2xl font-bold">¥{marketStats.currentPrice.toFixed(2)}</p>
                <p className={`text-sm flex items-center gap-1 ${marketStats.priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {getTrendIcon(marketStats.trend)}
                  {marketStats.priceChange >= 0 ? '+' : ''}{marketStats.priceChange.toFixed(2)}%
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <div className="card-electric card-content-standard">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground-secondary">交易量</p>
                <p className="text-2xl font-bold">{marketStats.volume.toFixed(1)}</p>
                <p className="text-sm text-foreground-muted">MWh</p>
              </div>
              <PieChart className="h-8 w-8 text-green-600" />
            </div>
          </div>

          <div className="card-electric card-content-standard">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground-secondary">波动性</p>
                <p className={`text-2xl font-bold capitalize ${getVolatilityColor(marketStats.volatility)}`}>
                  {marketStats.volatility === 'high' ? '高' : marketStats.volatility === 'medium' ? '中' : '低'}
                </p>
                <p className="text-sm text-foreground-muted">风险水平</p>
              </div>
              <AlertTriangle className={`h-8 w-8 ${getVolatilityColor(marketStats.volatility)}`} />
            </div>
          </div>

          <div className="card-electric card-content-standard">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground-secondary">市场趋势</p>
                <p className="text-2xl font-bold capitalize">
                  {marketStats.trend === 'rising' ? '上涨' : marketStats.trend === 'falling' ? '下跌' : '平稳'}
                </p>
                <p className="text-sm text-foreground-muted">总体方向</p>
              </div>
              <Activity className="h-8 w-8 text-purple-600" />
            </div>
          </div>
          </div>
        </div>
      )}

      {/* 分析图表 */}
      <div className="page-section">
        <div className="border-b border-border">
          <nav className="tab-list">
            {[
              { key: 'overview', label: '市场概览' },
              { key: 'price', label: '价格分析' },
              { key: 'volume', label: '交易量分析' },
              { key: 'risk', label: '风险指标' }
            ].map(({ key, label }) => (
              <button
                key={key}
                className={`tab-button ${
                  activeTab === key ? 'active' : ''
                }`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="py-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card-electric card-content-standard">
                <h3 className="text-lg font-semibold mb-4">价格趋势</h3>
                <PriceTrendChart data={trendData} />
              </div>
              <div className="card-electric card-content-standard">
                <h3 className="text-lg font-semibold mb-4">交易量分布</h3>
                <PriceTrendChart data={trendData} />
              </div>
            </div>
          )}

          {activeTab === 'price' && analysis && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground">平均价格</h4>
                  <p className="text-2xl font-bold text-blue-600">¥{analysis.priceAnalysis.avgPrice.toFixed(2)}</p>
                </div>
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground">价格区间</h4>
                  <p className="text-2xl font-bold text-green-600">¥{analysis.priceAnalysis.priceRange.toFixed(2)}</p>
                </div>
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground">波动指数</h4>
                  <p className="text-2xl font-bold text-orange-600">{(analysis.priceAnalysis.volatilityIndex * 100).toFixed(1)}%</p>
                </div>
              </div>
              <div className="card-electric card-content-standard">
                <h3 className="text-heading-4 text-foreground mb-spacing-md">价格详细分析</h3>
                <PriceTrendChart data={trendData} title="价格详细分析" />
              </div>
            </div>
          )}

          {activeTab === 'volume' && analysis && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground mb-spacing-sm">总交易量</h4>
                  <p className="text-3xl font-bold text-electric-blue">{analysis.volumeAnalysis.totalVolume.toFixed(1)} MWh</p>
                  <p className="text-sm text-foreground-muted mt-spacing-xs">平均: {analysis.volumeAnalysis.avgVolume.toFixed(1)} MWh/h</p>
                </div>
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground mb-spacing-sm">峰谷时段</h4>
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-foreground-secondary">峰时: </span>
                      <span className="text-sm">
                        {analysis.volumeAnalysis.peakHours.map(h => `${h}:00`).join(', ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-foreground-secondary">谷时: </span>
                      <span className="text-sm">
                        {analysis.volumeAnalysis.offPeakHours.map(h => `${h}:00`).join(', ')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'risk' && analysis && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground">VaR (95%)</h4>
                  <p className="text-2xl font-bold text-status-error">{analysis.riskMetrics.var95.toFixed(2)}%</p>
                  <p className="text-sm text-foreground-muted mt-spacing-xs">风险价值</p>
                </div>
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground">最大回撤</h4>
                  <p className="text-2xl font-bold text-status-warning">{analysis.riskMetrics.maxDrawdown.toFixed(2)}%</p>
                  <p className="text-sm text-foreground-muted mt-spacing-xs">历史最大损失</p>
                </div>
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground">夏普比率</h4>
                  <p className="text-2xl font-bold text-electric-blue">{analysis.riskMetrics.sharpeRatio.toFixed(2)}</p>
                  <p className="text-sm text-foreground-muted mt-spacing-xs">风险调整收益</p>
                </div>
                <div className="card-electric card-content-standard">
                  <h4 className="font-semibold text-foreground">相关性指数</h4>
                  <p className="text-2xl font-bold text-electric-purple">{analysis.riskMetrics.correlationIndex.toFixed(2)}</p>
                  <p className="text-sm text-foreground-muted mt-spacing-xs">市场相关性</p>
                </div>
              </div>
              
              <div className="card-electric card-content-standard">
                <h3 className="text-heading-4 text-foreground mb-spacing-md">风险评估建议</h3>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="h-5 w-5 text-status-warning mt-0.5" />
                    <div>
                      <p className="font-medium">价格波动风险</p>
                      <p className="text-sm text-foreground-muted">
                        当前市场波动性为{marketStats?.volatility === 'high' ? '高' : marketStats?.volatility === 'medium' ? '中' : '低'}水平，
                        建议{marketStats?.volatility === 'high' ? '采用保守策略，控制仓位' : '保持平衡策略'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="h-5 w-5 text-electric-blue mt-0.5" />
                    <div>
                      <p className="font-medium">流动性风险</p>
                      <p className="text-sm text-foreground-muted">
                        当前交易量{marketStats && marketStats.volume > 1200 ? '充足' : '中等'}，
                        {marketStats && marketStats.volume > 1200 ? '市场流动性良好' : '注意大额交易的市场冲击'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* 标签页内容结束 */}
      </div>
    </div>
  )
}

export default function MarketAnalysisPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <MarketAnalysisContent />
      </Layout>
    </ProtectedRoute>
  )
}
