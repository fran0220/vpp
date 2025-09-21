'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import PageHeader from '@/components/shared/PageHeader'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  Zap, 
  Cpu, 
  HardDrive, 
  Database, 
  Network,
  TrendingUp,
  
  Settings,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Activity,
  BarChart3
} from 'lucide-react'

interface SystemMetrics {
  timestamp: string
  cpu: {
    usage: number
    cores: number
    temperature: number
  }
  memory: {
    used: number
    total: number
    usage: number
  }
  disk: {
    used: number
    total: number
    usage: number
    iops: number
  }
  network: {
    inbound: number
    outbound: number
    latency: number
  }
  database: {
    connections: number
    queryTime: number
    cacheHitRate: number
  }
}

interface OptimizationRule {
  id: string
  name: string
  category: 'performance' | 'resource' | 'database' | 'network'
  description: string
  enabled: boolean
  threshold: number
  action: string
  lastTriggered?: string
  triggerCount: number
}

interface OptimizationSuggestion {
  id: string
  type: 'critical' | 'warning' | 'info'
  title: string
  description: string
  impact: 'high' | 'medium' | 'low'
  effort: 'high' | 'medium' | 'low'
  category: string
  implemented: boolean
}

export default function SystemOptimizationPage() {
  const [metrics, setMetrics] = useState<SystemMetrics[]>([])
  const [currentMetrics, setCurrentMetrics] = useState<SystemMetrics | null>(null)
  const [rules, setRules] = useState<OptimizationRule[]>([])
  const [suggestions, setSuggestions] = useState<OptimizationSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [autoOptimization, setAutoOptimization] = useState(true)

  // 模拟系统指标数据
  const generateMockMetrics = () => {
    const now = new Date()
    const history = []
    
    // 生成24小时历史数据
    for (let i = 23; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000)
      history.push({
        timestamp: time.toISOString(),
        cpu: {
          usage: 45 + Math.random() * 30,
          cores: 8,
          temperature: 45 + Math.random() * 20
        },
        memory: {
          used: 8192 + Math.random() * 4096,
          total: 16384,
          usage: 50 + Math.random() * 25
        },
        disk: {
          used: 256000,
          total: 512000,
          usage: 50 + Math.random() * 20,
          iops: 800 + Math.random() * 400
        },
        network: {
          inbound: 1024 + Math.random() * 512,
          outbound: 512 + Math.random() * 256,
          latency: 15 + Math.random() * 10
        },
        database: {
          connections: 15 + Math.random() * 10,
          queryTime: 45 + Math.random() * 30,
          cacheHitRate: 85 + Math.random() * 10
        }
      })
    }
    
    setMetrics(history)
    setCurrentMetrics(history[history.length - 1])
  }

  // 模拟优化规则数据
  const generateMockRules = () => {
    const mockRules: OptimizationRule[] = [
      {
        id: '1',
        name: 'CPU自动降频',
        category: 'performance',
        description: '当CPU使用率超过阈值时自动降低频率以减少发热',
        enabled: true,
        threshold: 80,
        action: '降低CPU频率至80%',
        lastTriggered: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        triggerCount: 3
      },
      {
        id: '2',
        name: '内存缓存清理',
        category: 'resource',
        description: '定期清理系统缓存以释放内存空间',
        enabled: true,
        threshold: 85,
        action: '清理系统缓存',
        triggerCount: 12
      },
      {
        id: '3',
        name: '数据库连接池优化',
        category: 'database',
        description: '动态调整数据库连接池大小以提高性能',
        enabled: false,
        threshold: 90,
        action: '扩展连接池',
        triggerCount: 0
      },
      {
        id: '4',
        name: '网络带宽限制',
        category: 'network',
        description: '在高负载时限制非关键应用的网络带宽',
        enabled: true,
        threshold: 75,
        action: '限制带宽至70%',
        lastTriggered: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        triggerCount: 1
      }
    ]
    setRules(mockRules)
  }

  // 模拟优化建议数据
  const generateMockSuggestions = () => {
    setLoading(true)
    
    // 模拟API延迟
    setTimeout(() => {
      const mockSuggestions: OptimizationSuggestion[] = [
        {
          id: '1',
          type: 'critical',
          title: '优化数据库查询性能',
          description: '检测到多个慢查询，建议添加索引并优化查询语句以提高响应速度',
          impact: 'high',
          effort: 'medium',
          category: '数据库',
          implemented: false
        },
        {
          id: '2',
          type: 'warning',
          title: '启用Redis缓存',
          description: '系统缓存命中率较低，建议启用Redis缓存来减少数据库负载',
          impact: 'high',
          effort: 'low',
          category: '缓存',
          implemented: false
        },
        {
          id: '3',
          type: 'info',
          title: '压缩静态资源',
          description: '启用Gzip压缩可以减少网络传输时间，提升用户体验',
          impact: 'medium',
          effort: 'low',
          category: '网络',
          implemented: true
        },
        {
          id: '4',
          type: 'warning',
          title: '增加服务器内存',
          description: '当前内存使用率较高，建议增加内存容量以避免性能瓶颈',
          impact: 'medium',
          effort: 'high',
          category: '硬件',
          implemented: false
        }
      ]
      
      setSuggestions(mockSuggestions)
      setLoading(false)
    }, 1000)
  }

  // 执行优化 (模拟)
  const executeOptimization = (suggestionId: string) => {
    setSuggestions(prev => 
      prev.map(suggestion => 
        suggestion.id === suggestionId 
          ? { ...suggestion, implemented: true }
          : suggestion
      )
    )
    console.log('执行优化建议:', suggestionId)
  }

  // 切换规则状态 (模拟)
  const toggleRule = (ruleId: string, enabled: boolean) => {
    setRules(prev =>
      prev.map(rule =>
        rule.id === ruleId
          ? { ...rule, enabled }
          : rule
      )
    )
    console.log('切换规则状态:', ruleId, enabled)
  }

  useEffect(() => {
    generateMockMetrics()
    generateMockRules()
    generateMockSuggestions()
    
    // 定时刷新指标 (模拟)
    const interval = setInterval(generateMockMetrics, 30000)
    return () => clearInterval(interval)
  }, [])

  const getUsageColor = (usage: number) => {
    if (usage > 80) return 'text-status-error'
    if (usage > 60) return 'text-status-warning'
    return 'text-status-success'
  }

  const getSuggestionIcon = (type: string) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="w-5 h-5 text-status-error" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-status-warning" />
      default:
        return <CheckCircle className="w-5 h-5 text-electric-blue" />
    }
  }

  const getImpactBadge = (impact: string) => {
    const impactConfig = {
      high: { variant: 'destructive' as const, label: '高影响' },
      medium: { variant: 'warning' as const, label: '中影响' },
      low: { variant: 'success' as const, label: '低影响' }
    }
    
    const config = impactConfig[impact as keyof typeof impactConfig] || impactConfig.low
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const tabs = [
    { id: 'overview', label: '系统概览', icon: Activity },
    { id: 'suggestions', label: '优化建议', icon: TrendingUp },
    { id: 'rules', label: '优化规则', icon: Settings },
    { id: 'analysis', label: '性能分析', icon: BarChart3 }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <PageHeader 
            title="性能优化"
            subtitle="系统性能监控与智能优化"
            icon={Settings}
            actions={
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-foreground-secondary">自动优化</span>
                <button
                  onClick={() => setAutoOptimization(!autoOptimization)}
                  className={`switch-base ${autoOptimization ? 'switch-on' : 'switch-off'}`}
                >
                  <span
                    className={`switch-thumb ${autoOptimization ? 'switch-thumb-on' : 'switch-thumb-off'}`}
                  />
                </button>
              </div>
                <Button
                  variant="electric"
                  onClick={() => {
                    generateMockMetrics()
                    generateMockSuggestions()
                  }}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  刷新数据
                </Button>
              </div>
            }
          />

          {/* 系统指标概览 */}
          <div className="page-section">
            <div className="metric-grid metric-grid-4">
            <Card className="metric-card">
              <div className="metric-header">
                <div>
                  <p className="metric-title">CPU使用率</p>
                  <p className={`metric-value ${currentMetrics ? getUsageColor(currentMetrics.cpu.usage) : 'text-foreground'}`}>
                    {currentMetrics ? currentMetrics.cpu.usage.toFixed(1) : '--'}%
                  </p>
                  <p className="text-xs text-foreground-muted mt-1">
                    {currentMetrics ? `${currentMetrics.cpu.cores} 核心` : '--'}
                  </p>
                </div>
                <Cpu className="w-8 h-8 text-electric-blue" />
              </div>
            </Card>

            <Card className="card-electric p-spacing-lg">
              <div className="flex-between">
                <div>
                  <p className="text-body-small text-foreground-muted">内存使用率</p>
                  <p className={`power-metric-value ${currentMetrics ? getUsageColor(currentMetrics.memory.usage) : 'text-foreground'}`}>
                    {currentMetrics ? currentMetrics.memory.usage.toFixed(1) : '--'}%
                  </p>
                  <p className="text-caption text-foreground-muted mt-1">
                    {currentMetrics ? `${(currentMetrics.memory.used / 1024).toFixed(1)}/${(currentMetrics.memory.total / 1024).toFixed(1)} GB` : '--'}
                  </p>
                </div>
                <HardDrive className="w-8 h-8 text-green-400" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">磁盘使用率</p>
                  <p className={`text-2xl font-bold ${currentMetrics ? getUsageColor(currentMetrics.disk.usage) : 'text-foreground'}`}>
                    {currentMetrics ? currentMetrics.disk.usage.toFixed(1) : '--'}%
                  </p>
                  <p className="text-xs text-foreground-muted mt-1">
                    {currentMetrics ? `IOPS: ${currentMetrics.disk.iops}` : '--'}
                  </p>
                </div>
                <Database className="w-8 h-8 text-purple-400" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">网络延迟</p>
                  <p className="text-2xl font-bold text-foreground">
                    {currentMetrics ? currentMetrics.network.latency.toFixed(0) : '--'}ms
                  </p>
                  <p className="text-xs text-foreground-muted mt-1">
                    {currentMetrics ? `${(currentMetrics.network.inbound / 1024).toFixed(1)}MB/s` : '--'}
                  </p>
                </div>
                <Network className="w-8 h-8 text-yellow-400" />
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
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* 性能趋势图 */}
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">性能趋势</h3>
                    <BaseChart
                      data={metrics.map(m => ({
                        time: new Date(m.timestamp).toLocaleTimeString('zh-CN', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        }),
                        cpu: m.cpu.usage,
                        memory: m.memory.usage,
                        disk: m.disk.usage
                      }))}
                      type="line"
                      height="300px"
                      options={{
                        xAxis: { dataKey: 'time' },
                        lines: [
                          { dataKey: 'cpu', stroke: '#3b82f6', name: 'CPU' },
                          { dataKey: 'memory', stroke: '#10b981', name: '内存' },
                          { dataKey: 'disk', stroke: '#8b5cf6', name: '磁盘' }
                        ]
                      }}
                    />
                  </div>

                  {/* 数据库性能 */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-3">数据库连接</h4>
                      <div className="text-center">
                        <p className="text-3xl font-bold text-electric-blue">
                          {currentMetrics?.database.connections || 0}
                        </p>
                        <p className="text-foreground-muted text-sm">活跃连接数</p>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">查询性能</h4>
                      <div className="text-center">
                        <p className="text-3xl font-bold text-green-400">
                          {currentMetrics?.database.queryTime.toFixed(1) || 0}ms
                        </p>
                        <p className="text-foreground-muted text-sm">平均查询时间</p>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">缓存命中率</h4>
                    <div className="text-center">
                      <p className="text-3xl font-bold text-electric-purple">
                        {currentMetrics?.database.cacheHitRate.toFixed(1) || 0}%
                      </p>
                      <p className="text-foreground-muted text-sm">缓存效率</p>
                    </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'suggestions' && (
                <div className="space-y-6">
                  {loading ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                        <p className="text-foreground-muted">分析系统性能...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {suggestions.map((suggestion) => (
                        <Card key={suggestion.id} className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3 flex-1">
                              {getSuggestionIcon(suggestion.type)}
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <h4 className="text-lg font-semibold text-foreground">{suggestion.title}</h4>
                                  {getImpactBadge(suggestion.impact)}
                                  <Badge variant="secondary">{suggestion.category}</Badge>
                                </div>
                                <p className="text-foreground-muted mb-3">{suggestion.description}</p>
                                <div className="flex items-center space-x-4 text-sm">
                                  <span className="text-foreground-muted">
                                    实施难度: <span className="text-foreground">{suggestion.effort}</span>
                                  </span>
                                  <span className="text-foreground-muted">
                                    预期影响: <span className="text-foreground">{suggestion.impact}</span>
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex space-x-2 ml-4">
                              {!suggestion.implemented && (
                                <Button
                                  variant="electric"
                                  size="sm"
                                  onClick={() => executeOptimization(suggestion.id)}
                                >
                                  <Zap className="w-4 h-4 mr-1" />
                                  执行
                                </Button>
                              )}
                              {suggestion.implemented && (
                                <Badge variant="success">已实施</Badge>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'rules' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-foreground">自动优化规则</h3>
                    <Button variant="electric" size="sm">
                      <Settings className="w-4 h-4 mr-2" />
                      添加规则
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {rules.map((rule) => (
                      <Card key={rule.id} className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h4 className="text-lg font-semibold text-foreground">{rule.name}</h4>
                              <Badge variant={rule.enabled ? 'success' : 'secondary'}>
                                {rule.enabled ? '启用' : '禁用'}
                              </Badge>
                              <Badge variant="electric">{rule.category}</Badge>
                            </div>
                            <p className="text-foreground-muted mb-3">{rule.description}</p>
                            <div className="flex items-center space-x-4 text-sm">
                              <span className="text-foreground-muted">
                                阈值: <span className="text-foreground">{rule.threshold}%</span>
                              </span>
                              <span className="text-foreground-muted">
                                触发次数: <span className="text-white">{rule.triggerCount}</span>
                              </span>
                              {rule.lastTriggered && (
                                <span className="text-foreground-muted">
                                  最后触发: <span className="text-white">{new Date(rule.lastTriggered).toLocaleString()}</span>
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => toggleRule(rule.id, !rule.enabled)}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                rule.enabled ? 'bg-blue-600' : 'bg-gray-600'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-background-card transition-transform ${
                                  rule.enabled ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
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

              {activeTab === 'analysis' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-white mb-4">性能分析报告</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-4">资源利用率分析</h4>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">CPU峰值利用率</span>
                          <span className="text-red-400 font-semibold">85.2%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">内存平均利用率</span>
                          <span className="text-yellow-400 font-semibold">72.8%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">磁盘I/O峰值</span>
                          <span className="text-blue-400 font-semibold">1,250 IOPS</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">网络带宽峰值</span>
                          <span className="text-green-400 font-semibold">156 MB/s</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-4">优化效果统计</h4>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">已执行优化</span>
                          <span className="text-green-400 font-semibold">12 项</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">性能提升</span>
                          <span className="text-green-400 font-semibold">+18.5%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">资源节省</span>
                          <span className="text-blue-400 font-semibold">15.2%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">响应时间改善</span>
                          <span className="text-purple-400 font-semibold">-25ms</span>
                        </div>
                      </div>
                    </Card>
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
