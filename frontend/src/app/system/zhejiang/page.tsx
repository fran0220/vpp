'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import PageHeader from '@/components/shared/PageHeader'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  Link, 
  Activity, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Settings,
  RefreshCw,
  Database,
  Send,
  Download,
  Clock,
  
  Key
} from 'lucide-react'

interface ConnectionStatus {
  service: string
  status: 'connected' | 'disconnected' | 'error' | 'maintenance'
  lastConnected: string
  responseTime: number
  uptime: number
  errorCount: number
}

interface DataSync {
  id: string
  dataType: string
  direction: 'upload' | 'download' | 'bidirectional'
  status: 'success' | 'failed' | 'pending' | 'syncing'
  lastSync: string
  nextSync: string
  recordCount: number
  errorMessage?: string
}

interface ApiCall {
  id: string
  endpoint: string
  method: string
  timestamp: string
  responseTime: number
  status: number
  success: boolean
  requestSize: number
  responseSize: number
}

interface ZhejiangMetrics {
  totalCalls: number
  successRate: number
  avgResponseTime: number
  dataVolume: number
  lastSync: string
  callTrend: Array<{
    time: string
    calls: number
    errors: number
    responseTime: number
  }>
}

export default function ZhejiangIntegrationPage() {
  const [connections, setConnections] = useState<ConnectionStatus[]>([])
  const [syncs, setSyncs] = useState<DataSync[]>([])
  const [apiCalls, setApiCalls] = useState<ApiCall[]>([])
  const [metrics, setMetrics] = useState<ZhejiangMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('status')
  const [testConnection, setTestConnection] = useState(false)

  // 模拟连接状态数据
  const generateMockConnectionStatus = () => {
    const mockConnections: ConnectionStatus[] = [
      {
        service: '浙江电力交易平台',
        status: 'connected',
        lastConnected: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        responseTime: 145,
        uptime: 99.8,
        errorCount: 0
      },
      {
        service: '市场数据服务',
        status: 'connected',
        lastConnected: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
        responseTime: 89,
        uptime: 99.9,
        errorCount: 1
      },
      {
        service: '报价提交服务',
        status: 'error',
        lastConnected: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        responseTime: 0,
        uptime: 95.2,
        errorCount: 5
      },
      {
        service: '结算数据服务',
        status: 'maintenance',
        lastConnected: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        responseTime: 0,
        uptime: 98.5,
        errorCount: 2
      }
    ]

    const mockMetrics: ZhejiangMetrics = {
      totalCalls: 15420,
      successRate: 98.3,
      avgResponseTime: 156,
      dataVolume: 2.5 * 1024 * 1024 * 1024, // 2.5GB
      lastSync: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      callTrend: Array.from({ length: 24 }, (_, i) => ({
        time: new Date(Date.now() - (23 - i) * 60 * 60 * 1000).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        calls: 50 + Math.random() * 100,
        errors: Math.random() * 5,
        responseTime: 100 + Math.random() * 100
      }))
    }

    setConnections(mockConnections)
    setMetrics(mockMetrics)
  }

  // 模拟数据同步状态
  const generateMockDataSyncs = () => {
    const mockSyncs: DataSync[] = [
      {
        id: '1',
        dataType: '市场电价数据',
        direction: 'download',
        status: 'success',
        lastSync: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        nextSync: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        recordCount: 1520
      },
      {
        id: '2',
        dataType: '发电计划数据',
        direction: 'upload',
        status: 'syncing',
        lastSync: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        nextSync: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        recordCount: 48
      },
      {
        id: '3',
        dataType: '交易结果数据',
        direction: 'bidirectional',
        status: 'failed',
        lastSync: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        nextSync: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        recordCount: 0,
        errorMessage: '连接超时：无法访问远程服务器'
      },
      {
        id: '4',
        dataType: '机组运行数据',
        direction: 'upload',
        status: 'pending',
        lastSync: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        nextSync: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        recordCount: 288
      }
    ]

    setSyncs(mockSyncs)
  }

  // 模拟API调用记录
  const generateMockApiCalls = () => {
    setLoading(true)
    
    setTimeout(() => {
      const mockCalls: ApiCall[] = Array.from({ length: 20 }, (_, i) => ({
        id: `call_${i}`,
        endpoint: [
          '/api/market/prices',
          '/api/bidding/submit',
          '/api/generation/plans',
          '/api/settlement/results',
          '/api/units/status'
        ][i % 5],
        method: ['GET', 'POST', 'PUT', 'GET', 'GET'][i % 5],
        timestamp: new Date(Date.now() - i * 5 * 60 * 1000).toISOString(),
        responseTime: 50 + Math.random() * 200,
        status: Math.random() > 0.1 ? 200 : [400, 404, 500][Math.floor(Math.random() * 3)],
        success: Math.random() > 0.1,
        requestSize: 1024 + Math.random() * 2048,
        responseSize: 2048 + Math.random() * 8192
      }))

      setApiCalls(mockCalls)
      setLoading(false)
    }, 800)
  }

  // 测试连接 (模拟)
  const testConnectionToZhejiang = () => {
    setTestConnection(true)
    
    // 模拟连接测试延迟
    setTimeout(() => {
      console.log('连接测试完成')
      generateMockConnectionStatus()
      setTestConnection(false)
    }, 2000)
  }

  // 手动同步数据 (模拟)
  const manualSync = (syncId: string) => {
    setSyncs(prev =>
      prev.map(sync =>
        sync.id === syncId
          ? { ...sync, status: 'syncing' as const }
          : sync
      )
    )
    
    // 模拟同步完成
    setTimeout(() => {
      setSyncs(prev =>
        prev.map(sync =>
          sync.id === syncId
            ? { 
                ...sync, 
                status: 'success' as const, 
                lastSync: new Date().toISOString(),
                recordCount: Math.floor(Math.random() * 1000) + 100
              }
            : sync
        )
      )
      console.log('手动同步完成:', syncId)
    }, 3000)
  }

  useEffect(() => {
    generateMockConnectionStatus()
    generateMockDataSyncs()
    generateMockApiCalls()
    
    // 定时刷新状态 (模拟)
    const interval = setInterval(() => {
      generateMockConnectionStatus()
      generateMockDataSyncs()
    }, 30000)
    
    return () => clearInterval(interval)
  }, [])

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      connected: { variant: 'success' as const, label: '已连接', icon: CheckCircle },
      disconnected: { variant: 'secondary' as const, label: '未连接', icon: XCircle },
      error: { variant: 'destructive' as const, label: '错误', icon: AlertTriangle },
      maintenance: { variant: 'warning' as const, label: '维护中', icon: Settings }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.disconnected
    const IconComponent = config.icon
    
    return (
      <div className="flex items-center space-x-1">
        <IconComponent className="w-4 h-4" />
        <Badge variant={config.variant}>{config.label}</Badge>
      </div>
    )
  }

  const getSyncStatusBadge = (status: string) => {
    const statusConfig = {
      success: { variant: 'success' as const, label: '成功' },
      failed: { variant: 'destructive' as const, label: '失败' },
      pending: { variant: 'warning' as const, label: '等待中' },
      syncing: { variant: 'electric' as const, label: '同步中' }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getDirectionIcon = (direction: string) => {
    switch (direction) {
      case 'upload':
        return <Send className="w-4 h-4 text-electric-blue" />
      case 'download':
        return <Download className="w-4 h-4 text-status-success" />
      case 'bidirectional':
        return <RefreshCw className="w-4 h-4 text-electric-purple" />
      default:
        return <Database className="w-4 h-4 text-foreground-muted" />
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const tabs = [
    { id: 'status', label: '连接状态', icon: Link },
    { id: 'sync', label: '数据同步', icon: RefreshCw },
    { id: 'api', label: 'API调用', icon: Activity },
    { id: 'config', label: '配置管理', icon: Settings }
  ]

  // 页面操作按钮
  const pageActions = (
    <div className="flex-start gap-spacing-sm">
      <Button
        variant="outline"
        size="sm"
        onClick={testConnectionToZhejiang}
        disabled={testConnection}
      >
        <Link className={`w-4 h-4 mr-2 ${testConnection ? 'animate-pulse' : ''}`} />
        {testConnection ? '测试中...' : '测试连接'}
      </Button>
      <Button
        variant="electric"
        size="sm"
        onClick={() => {
          generateMockConnectionStatus()
          generateMockDataSyncs()
          generateMockApiCalls()
        }}
      >
        <RefreshCw className="w-4 h-4 mr-2" />
        刷新状态
      </Button>
    </div>
  )

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 页面标题 */}
          <PageHeader
            title="浙江交易中心对接"
            subtitle="浙江电力交易中心系统集成与数据同步管理"
            icon={Link}
            actions={pageActions}
          />

          {/* 连接概览 */}
          <div className="page-section">
            <div className="card-grid card-grid-4 gap-spacing-lg">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">API调用总数</p>
                  <p className="text-2xl font-bold text-white">
                    {metrics?.totalCalls || 0}
                  </p>
                </div>
                <Activity className="w-8 h-8 text-electric-blue" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">成功率</p>
                  <p className="text-2xl font-bold text-white">
                    {metrics ? metrics.successRate.toFixed(1) : 0}%
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-status-success" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">平均响应时间</p>
                  <p className="text-2xl font-bold text-white">
                    {metrics ? metrics.avgResponseTime.toFixed(0) : 0}ms
                  </p>
                </div>
                <Clock className="w-8 h-8 text-status-warning" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">数据传输量</p>
                  <p className="text-2xl font-bold text-white">
                    {metrics ? formatBytes(metrics.dataVolume) : '0 B'}
                  </p>
                </div>
                <Database className="w-8 h-8 text-electric-purple" />
              </div>
            </Card>
            </div>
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
              {activeTab === 'status' && (
                <div className="space-y-6">
                  {/* 服务连接状态 */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4">服务连接状态</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {connections.map((conn, index) => (
                        <Card key={index} className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-lg font-semibold text-white">{conn.service}</h4>
                            {getStatusBadge(conn.status)}
                          </div>
                          
                          <div className="space-y-3">
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">最后连接</span>
                              <span className="text-white">{new Date(conn.lastConnected).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">响应时间</span>
                              <span className="text-white">{conn.responseTime}ms</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">运行时间</span>
                              <span className="text-white">{conn.uptime.toFixed(1)}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">错误次数</span>
                              <span className={`font-semibold ${conn.errorCount > 0 ? 'text-status-error' : 'text-status-success'}`}>
                                {conn.errorCount}
                              </span>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>

                  {/* API调用趋势 */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4">API调用趋势</h3>
                    {metrics && (
                      <BaseChart
                        data={metrics.callTrend}
                        type="line"
                        height="300px"
                        options={{
                          xAxis: { dataKey: 'time' },
                          lines: [
                            { dataKey: 'calls', stroke: '#3b82f6', name: '调用次数' },
                            { dataKey: 'errors', stroke: '#ef4444', name: '错误次数' },
                            { dataKey: 'responseTime', stroke: '#10b981', name: '响应时间' }
                          ]
                        }}
                      />
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'sync' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">数据同步任务</h3>
                    <Button variant="electric" size="sm">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      全部同步
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {syncs.map((sync) => (
                      <Card key={sync.id} className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3 flex-1">
                            {getDirectionIcon(sync.direction)}
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <h4 className="text-lg font-semibold text-white">{sync.dataType}</h4>
                                {getSyncStatusBadge(sync.status)}
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                <div>
                                  <span className="text-foreground-muted">最后同步: </span>
                                  <span className="text-white">{new Date(sync.lastSync).toLocaleString()}</span>
                                </div>
                                <div>
                                  <span className="text-foreground-muted">下次同步: </span>
                                  <span className="text-white">{new Date(sync.nextSync).toLocaleString()}</span>
                                </div>
                                <div>
                                  <span className="text-foreground-muted">记录数: </span>
                                  <span className="text-white">{sync.recordCount.toLocaleString()}</span>
                                </div>
                              </div>
                              {sync.errorMessage && (
                                <div className="mt-2 p-2 bg-red-900/20 border border-red-500/20 rounded text-red-400 text-sm">
                                  {sync.errorMessage}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => manualSync(sync.id)}
                              disabled={sync.status === 'syncing'}
                            >
                              <Send className="w-4 h-4" />
                            </Button>
                            <Button variant="outline" size="sm">
                              <Settings className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'api' && (
                <div className="space-y-6">
                  {loading ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                        <p className="text-foreground-muted">加载API调用记录...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-background-tertiary">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              端点
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              方法
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              状态码
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              响应时间
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              请求大小
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              响应大小
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              时间
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {apiCalls.map((call) => (
                            <tr key={call.id} className="hover:bg-background-hover">
                              <td className="px-6 py-4 text-sm text-foreground font-medium">
                                {call.endpoint}
                              </td>
                              <td className="px-6 py-4">
                                <Badge variant="electric">{call.method}</Badge>
                              </td>
                              <td className="px-6 py-4">
                                <Badge variant={call.success ? 'success' : 'destructive'}>
                                  {call.status}
                                </Badge>
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-muted">
                                {call.responseTime}ms
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-muted">
                                {formatBytes(call.requestSize)}
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-muted">
                                {formatBytes(call.responseSize)}
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-muted">
                                {new Date(call.timestamp).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'config' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-white mb-4">连接配置</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-4">基础配置</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-foreground-secondary mb-2">API基础URL</label>
                          <Input
                            value="https://api.zj-power-exchange.com"
                            readOnly
                            className="bg-gray-800"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground-secondary mb-2">API版本</label>
                          <Input
                            value="v2.1"
                            readOnly
                            className="bg-gray-800"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground-secondary mb-2">超时时间</label>
                          <Input
                            value="30000ms"
                            className="bg-gray-800"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">重试次数</label>
                          <Input
                            value="3"
                            className="bg-gray-800"
                          />
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">认证配置</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">客户端ID</label>
                          <Input
                            value="ZJPX_CLIENT_001"
                            readOnly
                            className="bg-gray-800"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">证书状态</label>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="w-5 h-5 text-green-400" />
                            <span className="text-green-400">有效</span>
                            <span className="text-foreground-muted text-sm">(到期: 2025-12-31)</span>
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">加密方式</label>
                          <Input
                            value="RSA-2048 + AES-256"
                            readOnly
                            className="bg-gray-800"
                          />
                        </div>
                        <Button variant="outline" className="w-full">
                          <Key className="w-4 h-4 mr-2" />
                          更新证书
                        </Button>
                      </div>
                    </Card>
                  </div>

                  <Card className="p-6">
                    <h4 className="text-md font-semibold text-foreground mb-4">同步配置</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">同步频率</label>
                        <select className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring">
                          <option value="5">每5分钟</option>
                          <option value="15">每15分钟</option>
                          <option value="30">每30分钟</option>
                          <option value="60">每小时</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">批量大小</label>
                        <Input
                          value="1000"
                          className="bg-gray-800"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">并发连接数</label>
                        <Input
                          value="5"
                          className="bg-gray-800"
                        />
                      </div>
                    </div>
                    
                    <div className="flex justify-end mt-6">
                      <Button variant="electric">
                        <Settings className="w-4 h-4 mr-2" />
                        保存配置
                      </Button>
                    </div>
                  </Card>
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
