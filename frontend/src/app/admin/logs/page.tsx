'use client';

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import PageHeader from '@/components/shared/PageHeader'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  FileText, 
  Search, 
  Filter, 
  Download, 
  RefreshCw,
  AlertTriangle,
  Info,
  XCircle,

  Database,
  Activity,
  Settings
} from 'lucide-react'

interface LogEntry {
  id: string
  timestamp: string
  level: 'debug' | 'info' | 'warning' | 'error' | 'critical'
  source: string
  module: string
  message: string
  details?: Record<string, unknown>
  userId?: string
  ip?: string
  userAgent?: string
  requestId?: string
}

interface LogStatistics {
  totalLogs: number
  errorCount: number
  warningCount: number
  infoCount: number
  debugCount: number
  criticalCount: number
  logTrend: Array<{
    time: string
    total: number
    errors: number
    warnings: number
  }>
  topSources: Array<{
    source: string
    count: number
    percentage: number
  }>
}

interface LogFilter {
  level: string
  source: string
  module: string
  startDate: string
  endDate: string
  search: string
  userId: string
}

export default function LogManagementPage() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [statistics, setStatistics] = useState<LogStatistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('logs')
  const [filter, setFilter] = useState<LogFilter>({
    level: 'all',
    source: 'all',
    module: 'all',
    startDate: new Date(new Date().setHours(0, 0, 0, 0)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    search: '',
    userId: ''
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  })
  const [autoRefresh, setAutoRefresh] = useState(false)

  // 获取日志数据
  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true)
      const _params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(filter.level !== 'all' && { level: filter.level }),
        ...(filter.source !== 'all' && { source: filter.source }),
        ...(filter.module !== 'all' && { module: filter.module }),
        ...(filter.startDate && { start_date: filter.startDate }),
        ...(filter.endDate && { end_date: filter.endDate }),
        ...(filter.search && { search: filter.search }),
        ...(filter.userId && { user_id: filter.userId })
      })

      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/admin/logs?${params}'))
      const data = await response.json()
      
      if (data.success) {
        setLogs(data.data.logs)
        setStatistics(data.data.statistics)
        setPagination(prev => ({
          ...prev,
          total: data.pagination.total,
          totalPages: data.pagination.totalPages
        }))
      }
    } catch (error) {
      console.error('获取日志失败:', error)
    } finally {
      setLoading(false)
    }
  }, [pagination.page, pagination.limit, filter])

  // 导出日志
  const exportLogs = async () => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/admin/logs/export'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'csv',
          filters: filter
        })
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `logs_${filter.startDate}_${filter.endDate}.csv`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('导出日志失败:', error)
    }
  }

  // 清理日志
  const cleanupLogs = async (days: number) => {
    if (!confirm(`确定要删除${days}天前的日志吗？此操作不可恢复。`)) return
    
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/admin/logs/cleanup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days })
      })
      
      if (response.ok) {
        await fetchLogs()
      }
    } catch (error) {
      console.error('清理日志失败:', error)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  // 自动刷新
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      if (pagination.page === 1) {
        fetchLogs()
      }
    }, 10000) // 10秒刷新一次

    return () => clearInterval(interval)
  }, [autoRefresh, pagination.page, fetchLogs])

  const getLevelBadge = (level: string) => {
    const levelConfig = {
      debug: { variant: 'secondary' as const, label: 'DEBUG', icon: Info },
      info: { variant: 'default' as const, label: 'INFO', icon: Info },
      warning: { variant: 'warning' as const, label: 'WARN', icon: AlertTriangle },
      error: { variant: 'destructive' as const, label: 'ERROR', icon: XCircle },
      critical: { variant: 'destructive' as const, label: 'CRITICAL', icon: XCircle }
    }
    
    const config = levelConfig[level as keyof typeof levelConfig] || levelConfig.info
    const IconComponent = config.icon
    
    return (
      <div className="flex items-center space-x-1">
        <IconComponent className="w-4 h-4" />
        <Badge variant={config.variant}>{config.label}</Badge>
      </div>
    )
  }

  const formatLogMessage = (message: string, maxLength: number = 100) => {
    if (message.length <= maxLength) return message
    return message.substring(0, maxLength) + '...'
  }

  const resetFilters = () => {
    setFilter({
      level: 'all',
      source: 'all',
      module: 'all',
      startDate: new Date(new Date().setHours(0, 0, 0, 0)).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      search: '',
      userId: ''
    })
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const tabs = [
    { id: 'logs', label: '日志列表', icon: FileText },
    { id: 'statistics', label: '统计分析', icon: Activity },
    { id: 'settings', label: '日志配置', icon: Settings }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="page-section">
            <PageHeader 
              title="日志管理"
              subtitle="系统日志监控与管理"
              icon={FileText}
              actions={
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-foreground-muted">自动刷新</span>
                    <button
                      onClick={() => setAutoRefresh(!autoRefresh)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        autoRefresh ? 'bg-electric-blue' : 'bg-border'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-background-card transition-transform ${
                          autoRefresh ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <Button
                    variant="outline"
                    onClick={exportLogs}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    导出日志
                  </Button>
                  <Button
                    variant="electric"
                    onClick={fetchLogs}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    刷新
                  </Button>
                </div>
              }
            />
          </div>

          {/* 日志统计概览 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground-muted">总日志数</p>
                    <p className="text-2xl font-bold text-foreground">
                      {statistics?.totalLogs.toLocaleString() || 0}
                    </p>
                  </div>
                  <FileText className="w-8 h-8 text-blue-400" />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground-muted">错误日志</p>
                    <p className="text-2xl font-bold text-foreground">
                      {statistics?.errorCount.toLocaleString() || 0}
                    </p>
                  </div>
                  <XCircle className="w-8 h-8 text-red-400" />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground-muted">警告日志</p>
                    <p className="text-2xl font-bold text-foreground">
                      {statistics?.warningCount.toLocaleString() || 0}
                    </p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-yellow-400" />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground-muted">信息日志</p>
                    <p className="text-2xl font-bold text-foreground">
                      {statistics?.infoCount.toLocaleString() || 0}
                    </p>
                  </div>
                  <Info className="w-8 h-8 text-green-400" />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground-muted">严重错误</p>
                    <p className="text-2xl font-bold text-foreground">
                      {statistics?.criticalCount.toLocaleString() || 0}
                    </p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-red-400" />
                </div>
              </Card>
            </div>
          </div>

          {/* 筛选器 */}
          <div className="page-section">
            <Card className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">日志级别</label>
                  <select
                    value={filter.level}
                    onChange={(e) => setFilter(prev => ({ ...prev, level: e.target.value }))}
                    className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                  >
                    <option value="all">全部级别</option>
                    <option value="debug">DEBUG</option>
                    <option value="info">INFO</option>
                    <option value="warning">WARNING</option>
                    <option value="error">ERROR</option>
                    <option value="critical">CRITICAL</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">日志源</label>
                  <select
                    value={filter.source}
                    onChange={(e) => setFilter(prev => ({ ...prev, source: e.target.value }))}
                    className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                  >
                    <option value="all">全部来源</option>
                    <option value="api">API</option>
                    <option value="database">数据库</option>
                    <option value="auth">认证</option>
                    <option value="trading">交易</option>
                    <option value="system">系统</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground-muted mb-2">开始日期</label>
                  <Input
                    type="date"
                    value={filter.startDate}
                    onChange={(e) => setFilter(prev => ({ ...prev, startDate: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground-muted mb-2">结束日期</label>
                  <Input
                    type="date"
                    value={filter.endDate}
                    onChange={(e) => setFilter(prev => ({ ...prev, endDate: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground-muted mb-2">搜索</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground-muted" />
                    <Input
                      placeholder="搜索日志内容"
                      value={filter.search}
                      onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="flex items-end space-x-2">
                  <Button variant="outline" onClick={resetFilters} className="flex-1">
                    <Filter className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* 标签页内容 */}
          <div className="page-section">
            <Card className="p-6">
            <CustomTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            <div className="mt-6">
              {activeTab === 'logs' && (
                <div className="space-y-6">
                  {loading ? (
                    <div className="flex-center h-64">
                      <div className="text-center">
                        <div className="loading-spinner mx-auto mb-4"></div>
                        <p className="text-foreground-muted">加载日志数据...</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-background-tertiary">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                                时间
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                                级别
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                                来源
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                                模块
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                                消息
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                                用户
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                                IP地址
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {logs.map((log) => (
                              <tr key={log.id} className="hover:bg-background-tertiary">
                                <td className="px-6 py-4 text-sm text-foreground-muted">
                                  {new Date(log.timestamp).toLocaleString()}
                                </td>
                                <td className="px-6 py-4">
                                  {getLevelBadge(log.level)}
                                </td>
                                <td className="px-6 py-4 text-sm text-foreground-muted">
                                  {log.source}
                                </td>
                                <td className="px-6 py-4 text-sm text-foreground-muted">
                                  {log.module}
                                </td>
                                <td className="px-6 py-4 text-sm text-foreground-muted max-w-md">
                                  <div title={log.message}>
                                    {formatLogMessage(log.message)}
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-foreground-muted">
                                  {log.userId || '-'}
                                </td>
                                <td className="px-6 py-4 text-sm text-foreground-muted">
                                  {log.ip || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* 分页 */}
                      {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-foreground-muted">
                            第 {pagination.page} 页，共 {pagination.totalPages} 页，总计 {pagination.total.toLocaleString()} 条记录
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={pagination.page <= 1}
                              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                            >
                              上一页
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={pagination.page >= pagination.totalPages}
                              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                            >
                              下一页
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {activeTab === 'statistics' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">日志趋势分析</h3>
                    {statistics && (
                      <BaseChart
                        data={statistics.logTrend}
                        type="line"
                        height="300px"
                        options={{
                          xAxis: { dataKey: 'time' },
                          lines: [
                            { dataKey: 'total', stroke: '#3b82f6', name: '总日志' },
                            { dataKey: 'errors', stroke: '#ef4444', name: '错误' },
                            { dataKey: 'warnings', stroke: '#f59e0b', name: '警告' }
                          ]
                        }}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="card-electric rounded-xl p-6">
                      <h4 className="text-heading-4 text-foreground mb-4">日志来源分布</h4>
                      {statistics && (
                        <div className="space-y-3">
                          {statistics.topSources.map((source, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-background-tertiary rounded-lg">
                              <span className="text-foreground">{source.source}</span>
                              <div className="flex items-center space-x-2">
                                <span className="text-foreground-muted">{source.count.toLocaleString()}</span>
                                <Badge variant="default">{source.percentage.toFixed(1)}%</Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="card-electric rounded-xl p-6">
                      <h4 className="text-heading-4 text-foreground mb-4">日志管理操作</h4>
                      <div className="space-y-3">
                        <button
                          className="btn-ghost-electric w-full justify-start flex items-center"
                          onClick={() => cleanupLogs(30)}
                        >
                          <Database className="w-4 h-4 mr-2" />
                          清理30天前的日志
                        </button>
                        <button
                          className="btn-ghost-electric w-full justify-start flex items-center"
                          onClick={() => cleanupLogs(90)}
                        >
                          <Database className="w-4 h-4 mr-2" />
                          清理90天前的日志
                        </button>
                        <button
                          className="btn-ghost-electric w-full justify-start flex items-center"
                          onClick={() => cleanupLogs(365)}
                        >
                          <Database className="w-4 h-4 mr-2" />
                          清理1年前的日志
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">日志配置</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-lg font-semibold text-foreground mb-4">日志级别配置</h4>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-foreground">DEBUG级别</span>
                          <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-border">
                            <span className="inline-block h-4 w-4 transform rounded-full bg-background translate-x-1" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground">INFO级别</span>
                          <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-electric-blue">
                            <span className="inline-block h-4 w-4 transform rounded-full bg-background translate-x-6" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground">WARNING级别</span>
                          <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-electric-blue">
                            <span className="inline-block h-4 w-4 transform rounded-full bg-background translate-x-6" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground">ERROR级别</span>
                          <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-electric-blue">
                            <span className="inline-block h-4 w-4 transform rounded-full bg-background translate-x-6" />
                          </button>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-lg font-semibold text-foreground mb-4">存储配置</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">日志保留天数</label>
                          <Input defaultValue="90" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">最大文件大小</label>
                          <Input defaultValue="100MB" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">轮转策略</label>
                          <select className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring">
                            <option value="daily">每日轮转</option>
                            <option value="weekly">每周轮转</option>
                            <option value="size">按大小轮转</option>
                          </select>
                        </div>
                      </div>
                    </Card>
                  </div>

                  <div className="flex justify-end">
                    <Button variant="electric">
                      <Settings className="w-4 h-4 mr-2" />
                      保存配置
                    </Button>
                  </div>
                </div>
              )}
            </div>
            </Card>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
