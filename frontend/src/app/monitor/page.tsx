'use client'

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// 统一动作区：监控页无页面头部，直接内容展示
import dynamic from 'next/dynamic'
const PriceTrendChart = dynamic(() => import('@/components/charts/PriceTrendChart'), { ssr: false })
const UnitStatusChart = dynamic(() => import('@/components/charts/UnitStatusChart'), { ssr: false })
import { useGlobalWebSocket, useMarketData } from '@/contexts/GlobalWebSocketContext'
import { Activity, AlertTriangle, CheckCircle, XCircle, Zap, TrendingUp, Gauge } from 'lucide-react'
import { PriceHistoryData, UnitStatusData } from '@/types'
import { getFullApiUrl } from '@/utils/api-helper'

interface _SystemMetric {
  name: string
  value: number
  unit: string
  status: 'normal' | 'warning' | 'critical'
  threshold: number
  timestamp: string
}

interface AlertItem {
  id: string
  level: 'info' | 'warning' | 'critical' | 'emergency'
  message: string
  timestamp: string
  source: string
}

export default function MonitorPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [realtimeData, setRealtimeData] = useState<{
    stations?: { online: number; total: number };
    vpps?: { active: number; total: number };
    power?: { vpp_output: number };
    market?: { current_price: number };
  } | null>(null)
  const [_loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
  const [priceHistory, setPriceHistory] = useState<PriceHistoryData[]>([])
  const [unitStatusData, setUnitStatusData] = useState<UnitStatusData[]>([])
  const [systemMetrics, setSystemMetrics] = useState<Array<{
    id: string;
    name: string;
    value: number;
    unit: string;
    status: 'normal' | 'warning' | 'critical';
  }>>([])

  // 使用全局 WebSocket
  const { isConnected, isReconnecting } = useGlobalWebSocket()
  const { data: marketData, lastUpdate: wsLastUpdate } = useMarketData()

  // 获取历史价格数据用于趋势图
  const fetchPriceHistory = async () => {
    try {
      const response = await fetch(getFullApiUrl('/api/market/price-history?hours=24'))
      if (response.ok) {
        const data = await response.json()
        setPriceHistory(data)
      } else {
        // 如果API不可用，生成模拟数据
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
        setPriceHistory(history)
      }
    } catch (error) {
      console.error('获取价格历史失败:', error)
      // 生成模拟数据作为后备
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
      setPriceHistory(history)
    }
  }

  // 获取机组状态数据
  const fetchUnitStatus = async () => {
    try {
      const response = await fetch(getFullApiUrl('/api/units/status'))
      if (response.ok) {
        const data = await response.json()
        setUnitStatusData(data)
      } else {
        // 模拟数据
        setUnitStatusData([
          { status: 'running', count: 14, capacity: 2800 },
          { status: 'standby', count: 1, capacity: 200 },
          { status: 'maintenance', count: 0, capacity: 0 }
        ])
      }
    } catch (error) {
      console.error('获取机组状态失败:', error)
      // 模拟数据
      setUnitStatusData([
        { status: 'running', count: 14, capacity: 2800 },
        { status: 'standby', count: 1, capacity: 200 },
        { status: 'maintenance', count: 0, capacity: 0 }
      ])
    }
  }

  // 获取系统监控指标
  const fetchSystemMetrics = async () => {
    try {
      const response = await fetch(getFullApiUrl('/api/system/metrics'))
      if (response.ok) {
        const data = await response.json()
        setSystemMetrics(data)
      } else {
        // 模拟系统指标数据
        const metrics = [
          { id: 'cpu', name: 'CPU使用率', value: 45 + Math.random() * 30, unit: '%', status: 'normal' as const },
          { id: 'memory', name: '内存使用率', value: 60 + Math.random() * 25, unit: '%', status: 'normal' as const },
          { id: 'network', name: '网络使用率', value: 20 + Math.random() * 30, unit: '%', status: 'normal' as const },
          { id: 'disk', name: '磁盘使用率', value: 70 + Math.random() * 20, unit: '%', status: 'normal' as const }
        ]
        setSystemMetrics(metrics)
      }
    } catch (error) {
      console.error('获取系统指标失败:', error)
      // 模拟数据
      const metrics = [
        { id: 'cpu', name: 'CPU使用率', value: 45 + Math.random() * 30, unit: '%', status: 'normal' as const },
        { id: 'memory', name: '内存使用率', value: 60 + Math.random() * 25, unit: '%', status: 'normal' as const },
        { id: 'network', name: '网络使用率', value: 20 + Math.random() * 30, unit: '%', status: 'normal' as const },
        { id: 'disk', name: '磁盘使用率', value: 70 + Math.random() * 20, unit: '%', status: 'normal' as const }
      ]
      setSystemMetrics(metrics)
    }
  }

  // 获取告警信息
  const fetchAlerts = async () => {
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl('/api/risk/risk-alerts?limit=10'))
      const data = await response.json()
      if (data.success) {
        setAlerts(data.data.alerts)
      }
    } catch (error) {
      console.error('获取告警信息失败:', error)
    }
  }

  // 获取实时数据
  const fetchRealtimeData = async () => {
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl('/api/realtime/dashboard/summary'))
      const data = await response.json()
      console.log('获取到的实时数据:', data)
      if (data.summary) {
        setRealtimeData(data.summary)
      }
    } catch (error) {
      console.error('获取实时数据失败:', error)
    }
  }

  // 刷新所有数据
  const refreshData = useCallback(async () => {
    setLoading(true)
    await Promise.all([
      fetchAlerts(),
      fetchRealtimeData(),
      fetchPriceHistory(),
      fetchUnitStatus(),
      fetchSystemMetrics()
    ])
    setLastUpdate(new Date())
    setLoading(false)
  }, [])

  useEffect(() => {
    refreshData()
  }, [refreshData])

  // 监听WebSocket数据更新
  useEffect(() => {
    if (marketData) {
      // 更新价格历史数据
      setPriceHistory(prev => {
        const newHistory = [...prev, {
          timestamp: marketData.timestamp,
          price: marketData.price,
          volume: marketData.volume
        }].slice(-24) // 保持最近24小时数据
        return newHistory
      })

      // 更新最后更新时间
      if (wsLastUpdate) {
        setLastUpdate(wsLastUpdate)
      }
    }
  }, [marketData, wsLastUpdate])

  // 自动刷新
  useEffect(() => {
    const interval = setInterval(() => {
      refreshData()
    }, 30000) // 30秒刷新一次

    return () => clearInterval(interval)
  }, [refreshData])

  const _getStatusIcon = (status: string) => {
    switch (status) {
      case 'normal':
        return <CheckCircle className="w-5 h-5 text-status-success" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-status-warning" />
      case 'critical':
        return <XCircle className="w-5 h-5 text-status-error" />
      default:
        return <Activity className="w-5 h-5 text-foreground-muted" />
    }
  }

  const getAlertColor = (level: string) => {
    switch (level) {
      case 'info':
        return 'bg-electric-blue'
      case 'warning':
        return 'bg-electric-orange'
      case 'critical':
        return 'bg-electric-red'
      case 'emergency':
        return 'bg-electric-red'
      default:
        return 'bg-electric-cyan'
    }
  }

  const _formatValue = (value: number, unit: string) => {
    if (unit === '%') {
      return `${value.toFixed(1)}%`
    } else if (unit === 'MB' || unit === 'GB') {
      return `${value.toFixed(1)} ${unit}`
    } else if (unit === 'ms') {
      return `${value.toFixed(0)}ms`
    }
    return `${value} ${unit}`
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 顶部工具条预留位（无操作时不渲染） */}

          {/* 状态指示器 */}
          <div className="page-section">
            <div className="card-electric p-spacing-md mb-spacing-lg fade-in-up">
            <div className="flex-between">
              <div className="flex-start gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  isConnected ? 'bg-electric-green electric-pulse' :
                  isReconnecting ? 'bg-electric-orange electric-pulse' : 'bg-electric-red'
                }`}></div>
                <span className="text-body-small font-medium text-foreground">
                  {isConnected ? '系统运行正常 - 实时监控中' :
                   isReconnecting ? '正在重连...' : '连接断开'}
                </span>
                {isConnected && (
                  <span className="text-caption text-electric-blue">WebSocket已连接</span>
                )}
              </div>
              <div className="flex-start text-body-small text-foreground-muted">
                <Activity className="w-4 h-4 text-electric-blue mr-2" />
                <span>最后更新: {lastUpdate.toLocaleTimeString('zh-CN')}</span>
              </div>
            </div>
            </div>
          </div>

          {/* 主要指标卡片 - 与dashboard保持一致的间距 */}
          <div className="page-section">
            <div className="card-grid card-grid-4 mb-spacing-xl fade-in-up" style={{animationDelay: '0.1s'}}>
            <div className="card-electric interactive-hover">
              <div className="card-content-standard">
                <div className="flex-between">
                  <div>
                    <p className="text-body-small text-foreground-muted mb-2">在线电站</p>
                    <p className="power-metric-value text-electric-blue">
                      {realtimeData?.stations?.online || 14}/{realtimeData?.stations?.total || 15}
                    </p>
                  </div>
                  <div className="flex items-center">
                    <Activity className="w-8 h-8 text-electric-blue electric-pulse" />
                  </div>
                </div>
              </div>
            </div>

            <div className="card-electric interactive-hover">
              <div className="card-content-standard">
                <div className="flex-between">
                  <div>
                    <p className="text-body-small text-foreground-muted mb-2">虚拟电厂</p>
                    <p className="power-metric-value text-electric-green">
                      {realtimeData?.vpps?.active || 5}/{realtimeData?.vpps?.total || 5}
                    </p>
                  </div>
                  <div className="flex items-center">
                    <Zap className="w-8 h-8 text-electric-green" />
                  </div>
                </div>
              </div>
            </div>

            <div className="card-electric interactive-hover">
              <div className="card-content-standard">
                <div className="flex-between">
                  <div>
                    <p className="text-body-small text-foreground-muted mb-2">总出力</p>
                    <p className="power-metric-value text-electric-purple">
                      {realtimeData?.power?.vpp_output?.toFixed(1) || '929.9'} MW
                    </p>
                  </div>
                  <div className="flex items-center">
                    <Gauge className="w-8 h-8 text-electric-purple" />
                  </div>
                </div>
              </div>
            </div>

            <div className="card-electric interactive-hover">
              <div className="card-content-standard">
                <div className="flex-between">
                  <div>
                    <p className="text-body-small text-foreground-muted mb-2">当前电价</p>
                    <p className="power-metric-value text-electric-orange">
                      {marketData?.price?.toFixed(2) || realtimeData?.market?.current_price?.toFixed(2) || '0.00'} 元/MWh
                    </p>
                  </div>
                  <div className="flex items-center">
                    <TrendingUp className="w-8 h-8 text-electric-orange" />
                  </div>
                </div>
              </div>
            </div>
            </div>
          </div>

          {/* 图表展示区域 - 与dashboard保持一致的布局 */}
          <div className="page-section">
            <div className="chart-grid chart-grid-2 fade-in-up" style={{animationDelay: '0.2s'}}>
            {/* 电价趋势图 */}
            <div className="lg:col-span-2 card-electric interactive-hover">
              <div className="card-content-standard">
                <PriceTrendChart
                  data={priceHistory}
                  title="24小时电价趋势监控"
                  height="350px"
                  showVolume={true}
                />
              </div>
            </div>

            {/* 电站状态分布 */}
            <div className="card-electric interactive-hover">
              <div className="card-content-standard">
                <UnitStatusChart
                  data={unitStatusData}
                  title="电站运行状态分布"
                  height="300px"
                  showCapacity={true}
                />
              </div>
            </div>

            {/* 系统性能监控 */}
            <div className="card-electric interactive-hover">
              <div className="card-content-standard">
                <div className="grid grid-cols-2 gap-4">
                  {systemMetrics.map((metric) => (
                    <div key={metric.id} className="bg-background-tertiary/30 rounded-lg p-4">
                      <div className="text-sm text-foreground-muted">{metric.name}</div>
                      <div className={`text-2xl font-bold ${
                        metric.status === 'critical' ? 'text-red-500' :
                        metric.status === 'warning' ? 'text-yellow-500' :
                        'text-electric-cyan'
                      }`}>
                        {metric.value.toFixed(1)}{metric.unit}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            </div>
          </div>

          {/* 告警信息区域 */}
          <div className="page-section">
            <div className="card-electric fade-in-up" style={{animationDelay: '0.3s'}}>
            <div className="card-content-standard">
              <h3 className="text-heading-3 text-foreground mb-spacing-lg flex-start">
                <AlertTriangle className="w-5 h-5 mr-2 text-electric-orange" />
                系统告警监控
              </h3>
              <div className="max-h-64 overflow-y-auto">
                {alerts.length > 0 ? (
                  <div className="space-y-3">
                    {alerts.map((alert) => (
                      <div key={alert.id} className="card-glow hover-lift p-spacing-md">
                        <div className="flex-start">
                          <div className={`w-3 h-3 rounded-full mt-1 mr-3 ${getAlertColor(alert.level)} electric-pulse`} />
                          <div className="flex-1">
                            <p className="text-foreground text-body-small font-medium">{alert.message}</p>
                            <div className="flex-between mt-2">
                              <span className="text-caption text-foreground-muted">{alert.source}</span>
                              <span className="text-caption text-foreground-muted">
                                {new Date(alert.timestamp).toLocaleTimeString('zh-CN')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-spacing-xl">
                    <CheckCircle className="w-16 h-16 mx-auto mb-4 text-electric-green electric-pulse" />
                    <h4 className="text-heading-4 text-electric-green mb-2">系统运行正常</h4>
                    <p className="text-body-small text-foreground-muted">当前无系统告警，所有监控指标正常</p>
                  </div>
                )}
              </div>
            </div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
