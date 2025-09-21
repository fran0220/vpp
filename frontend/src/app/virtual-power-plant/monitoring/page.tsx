'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import PageHeader from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared'
import {
  Activity,
  Zap,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Settings,
  Wifi,
  Factory,
  BarChart3,
  Gauge,
  Clock,
  Shield,
  Power,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { formatPower } from '@/lib/utils'

interface RealtimeData {
  timestamp: string
  stations: {
    total: number
    online: number
    offline: number
  }
  vpps: {
    total: number
    active: number
    inactive: number
  }
  power: {
    totalCapacity: number
    totalOutput: number
    utilizationRate: number
  }
  stationData: Array<{
    stationId: number
    activePower: number
    efficiency: number
    availability: number
    timestamp: string
  }>
  vppData: Array<{
    vppId: number
    totalActivePower: number
    onlineStations: number
    totalStations: number
    avgEfficiency: number
    netProfit: number
    timestamp: string
  }>
}

export default function MonitoringPage() {
  const [realtimeData, setRealtimeData] = useState<RealtimeData | null>(null)
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const { toast } = useToast()

  const fetchRealtimeData = useCallback(async () => {
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'
      const response = await fetch(`${apiBaseUrl}/api/realtime/dashboard/summary`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })

      if (!response.ok) {
        throw new Error('获取实时数据失败')
      }

      const data = await response.json()

      // 构造前端期望的数据结构
      const transformedData = {
        stations: {
          total: data.summary?.stations?.total || 0,
          online: data.summary?.stations?.online || 0,
          offline: (data.summary?.stations?.total || 0) - (data.summary?.stations?.online || 0)
        },
        vpps: {
          total: data.summary?.vpps?.total || 0,
          active: data.summary?.vpps?.active || 0,
          inactive: (data.summary?.vpps?.total || 0) - (data.summary?.vpps?.active || 0)
        },
        power: {
          totalOutput: data.summary?.power?.vpp_output || 0,
          totalCapacity: data.summary?.power?.total_capacity || 0,
          utilizationRate: data.summary?.power?.utilization_rate || 0,
        },
        // 模拟虚拟电厂数据
        vppData: Array.from({ length: data.summary?.vpps?.total || 3 }, (_, i) => ({
          vppId: i + 1,
          totalStations: Math.floor(Math.random() * 10) + 5,
          onlineStations: Math.floor(Math.random() * 8) + 3,
          totalActivePower: Math.random() * 100 + 50,
          avgEfficiency: Math.random() * 20 + 80,
          netProfit: Math.floor(Math.random() * 50000) + 20000,
          timestamp: new Date().toISOString(),
        })),
        // 模拟电站数据
        stationData: Array.from({ length: data.summary?.stations?.total || 15 }, (_, i) => ({
          stationId: i + 1,
          activePower: Math.random() * 20 + 5,
          efficiency: Math.random() * 20 + 80,
          availability: Math.random() * 30 + 70,
          timestamp: new Date().toISOString(),
        })),
        timestamp: new Date().toISOString()
      }

      setRealtimeData(transformedData)
      setLastUpdate(new Date())
      setLoading(false)
    } catch (_error) {
      console.error('获取实时数据失败:', _error)
      if (loading) {
        toast({
          title: "错误",
          description: "获取实时数据失败",
          variant: "destructive",
        })
      }
      setLoading(false)
    }
  }, [loading, toast])

  useEffect(() => {
    fetchRealtimeData()

    let interval: NodeJS.Timeout
    if (autoRefresh) {
      interval = setInterval(fetchRealtimeData, 30000) // 30秒刷新
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [autoRefresh, fetchRealtimeData])

  const handleRefresh = () => {
    setLoading(true)
    fetchRealtimeData()
  }

  const _getStatusColor = (rate: number) => {
    if (rate >= 90) return 'text-green-400'
    if (rate >= 70) return 'text-yellow-400'
    return 'text-red-400'
  }

  const _getStatusBgColor = (rate: number) => {
    if (rate >= 90) return 'bg-green-500/20'
    if (rate >= 70) return 'bg-yellow-500/20'
    return 'bg-red-500/20'
  }

  const _getStatusGlow = (rate: number) => {
    if (rate >= 90) return 'shadow-green-500/30'
    if (rate >= 70) return 'shadow-yellow-500/30'
    return 'shadow-red-500/30'
  }

  if (loading && !realtimeData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative mb-6">
            <div className="animate-spin rounded-full h-16 w-16 border-2 border-slate-700 border-t-cyan-400 mx-auto"></div>
            <div className="absolute inset-0 rounded-full bg-cyan-400/20 animate-pulse"></div>
          </div>
          <p className="text-slate-300 font-medium text-lg">正在加载实时监控数据...</p>
          <div className="mt-4 flex justify-center space-x-1">
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="page-section">
            <PageHeader 
              title="实时监控"
              subtitle="虚拟电厂实时运行状态监控与数据分析"
              icon={Activity}
              actions={
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-2 text-sm text-foreground-muted bg-background-tertiary rounded-lg px-3 py-2">
                    <Clock className="w-4 h-4 text-blue-400" />
                    <span>最后更新: {lastUpdate ? lastUpdate.toLocaleTimeString() : '-'}</span>
                  </div>
                  <button
                    className={`${autoRefresh ? 'btn-electric' : 'btn-outline'} button-sm`}
                    onClick={() => setAutoRefresh(!autoRefresh)}
                  >
                    <Activity className="w-4 h-4 mr-2" />
                    {autoRefresh ? '自动刷新' : '手动刷新'}
                  </button>
                  <button
                    className="btn-outline button-sm"
                    onClick={handleRefresh}
                    disabled={loading}
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    刷新
                  </button>
                </div>
              }
            />
          </div>

          {/* 系统状态概览 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              {/* 电站状态 */}
              <div className="data-center-card">
                <div className="card-content-standard">
                  <div className="flex items-center justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground-muted">电站状态</p>
                      <p className="text-3xl font-bold text-foreground">
                        {realtimeData?.stations.online || 0}/{realtimeData?.stations.total || 0}
                      </p>
                      <div className="flex items-center text-xs text-foreground-muted">
                        <Wifi className="w-3 h-3 mr-1" />
                        在线率: {realtimeData?.stations.total ?
                          ((realtimeData.stations.online / realtimeData.stations.total) * 100).toFixed(1) : 0}%
                      </div>
                    </div>
                    <Wifi className="w-8 h-8 text-foreground-muted" />
                  </div>
                </div>
              </div>

              {/* 虚拟电厂 */}
              <div className="data-center-card">
                <div className="card-content-standard">
                  <div className="flex items-center justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground-muted">虚拟电厂</p>
                      <p className="text-3xl font-bold text-foreground">
                        {realtimeData?.vpps.active || 0}/{realtimeData?.vpps.total || 0}
                      </p>
                      <div className="flex items-center text-xs text-foreground-muted">
                        <Zap className="w-3 h-3 mr-1" />
                        活跃率: {realtimeData?.vpps.total ?
                          ((realtimeData.vpps.active / realtimeData.vpps.total) * 100).toFixed(1) : 0}%
                      </div>
                    </div>
                    <Zap className="w-8 h-8 text-foreground-muted" />
                  </div>
                </div>
              </div>

              {/* 总出力 */}
              <div className="data-center-card">
                <div className="card-content-standard">
                  <div className="flex items-center justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground-muted">总出力</p>
                      <p className="text-3xl font-bold text-foreground">
                        {formatPower(realtimeData?.power.totalOutput || 0)}
                      </p>
                      <div className="flex items-center text-xs text-foreground-muted">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        装机: {formatPower(realtimeData?.power.totalCapacity || 0)}
                      </div>
                    </div>
                    <Power className="w-8 h-8 text-foreground-muted" />
                  </div>
                </div>
              </div>

              {/* 利用率 */}
              <div className="data-center-card">
                <div className="card-content-standard">
                  <div className="flex items-center justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground-muted">利用率</p>
                      <p className="text-3xl font-bold text-foreground">
                        {(realtimeData?.power.utilizationRate || 0).toFixed(1)}%
                      </p>
                      <div className="flex items-center text-xs text-foreground-muted">
                        <Gauge className="w-3 h-3 mr-1" />
                        {realtimeData?.power.utilizationRate && realtimeData.power.utilizationRate >= 80 ? '高负荷' :
                         realtimeData?.power.utilizationRate && realtimeData.power.utilizationRate >= 50 ? '中负荷' : '低负荷'}
                      </div>
                    </div>
                    <Gauge className="w-8 h-8 text-foreground-muted" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 虚拟电厂实时状态 */}
          <div className="page-section">
            <div className="data-center-card">
              <div className="card-header-standard">
                <h3 className="text-heading-3 flex items-center gap-3 text-foreground">
                  <Zap className="w-5 h-5 text-foreground-muted" />
                  虚拟电厂实时状态
                </h3>
              </div>
              <div className="card-content-standard">
                <div className="space-y-6">
                  {realtimeData?.vppData?.map((vpp) => (
                    <div key={vpp.vppId} className="card-electric">
                      <div className="card-content-standard">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-4">
                            <Zap className="w-6 h-6 text-foreground-muted" />
                            <div>
                              <h4 className="font-semibold text-foreground text-lg">虚拟电厂 #{vpp.vppId}</h4>
                              <p className="text-sm text-foreground-muted">
                                {vpp.onlineStations}/{vpp.totalStations} 电站在线
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-foreground">
                              {formatPower(vpp.totalActivePower)}
                            </p>
                            <p className="text-sm text-foreground-muted">当前出力</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-background-secondary rounded-lg p-3">
                            <p className="text-xs text-foreground-muted mb-1">平均效率</p>
                            <p className="font-bold text-foreground">{vpp.avgEfficiency.toFixed(1)}%</p>
                          </div>
                          <div className="bg-background-secondary rounded-lg p-3">
                            <p className="text-xs text-foreground-muted mb-1">净利润</p>
                            <p className="font-bold text-foreground">¥{vpp.netProfit.toLocaleString()}</p>
                          </div>
                          <div className="bg-background-secondary rounded-lg p-3">
                            <p className="text-xs text-foreground-muted mb-1">更新时间</p>
                            <p className="font-bold text-foreground font-mono">
                              {new Date(vpp.timestamp).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-16">
                      <Zap className="w-16 h-16 text-foreground-muted mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-foreground mb-2">暂无虚拟电厂数据</h3>
                      <p className="text-foreground-muted">等待实时数据接入...</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 电站实时状态 */}
          <div className="page-section">
            <div className="data-center-card">
              <div className="card-header-standard">
                <h3 className="text-heading-3 flex items-center gap-3 text-foreground">
                  <Factory className="w-5 h-5 text-foreground-muted" />
                  电站实时状态
                </h3>
              </div>
              <div className="card-content-standard">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {realtimeData?.stationData?.map((station) => (
                    <div key={station.stationId} className="card-electric">
                      <div className="card-content-standard">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <Factory className="w-4 h-4 text-foreground-muted" />
                            <span className="font-semibold text-foreground">电站 #{station.stationId}</span>
                          </div>
                          <StatusBadge 
                            status={station.availability > 0 ? 'online' : 'offline'}
                            customConfig={{
                              online: { label: '在线', className: 'badge-success' },
                              offline: { label: '离线', className: 'badge-neutral' }
                            }}
                          />
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-foreground-muted text-sm">出力</span>
                            <span className="font-bold text-foreground">{formatPower(station.activePower)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-foreground-muted text-sm">效率</span>
                            <span className="font-bold text-foreground">{station.efficiency.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-foreground-muted text-sm">可用率</span>
                            <span className="font-bold text-foreground">{station.availability.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between items-center pt-2 border-t border-border">
                            <span className="text-foreground-muted text-sm">更新时间</span>
                            <span className="font-bold text-foreground font-mono text-xs">
                              {new Date(station.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )) || (
                    <div className="col-span-full text-center py-16">
                      <Factory className="w-16 h-16 text-foreground-muted mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-foreground mb-2">暂无电站数据</h3>
                      <p className="text-foreground-muted">等待电站数据接入...</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 告警信息 */}
          <div className="page-section">
            <div className="data-center-card">
              <div className="card-header-standard">
                <h3 className="text-heading-3 flex items-center gap-3 text-foreground">
                  <AlertTriangle className="w-5 h-5 text-foreground-muted" />
                  系统告警
                </h3>
              </div>
              <div className="card-content-standard">
                <div className="text-center py-16">
                  <Shield className="w-16 h-16 text-foreground-muted mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-foreground mb-3">系统运行正常</h3>
                  <p className="text-foreground-muted mb-6">当前无异常告警信息，所有系统组件运行稳定</p>
                  <div className="flex justify-center space-x-4">
                    <button className="btn-outline button-sm">
                      <Settings className="w-4 h-4 mr-2" />
                      告警配置
                    </button>
                    <button className="btn-outline button-sm">
                      <BarChart3 className="w-4 h-4 mr-2" />
                      告警历史
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}