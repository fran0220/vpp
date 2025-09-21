'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

interface SystemStatus {
  overall_status: string
  system_score: number
  performance: {
    cpu_usage: number
    memory_usage: number
    disk_usage: number
  }
  health_checks: {
    total_checks: number
    healthy_checks: number
    overall_health: string
  }
  alerts: {
    active_alerts: number
    total_alerts_24h: number
    resolution_rate: number
  }
  services: Record<string, string>
}

interface Alert {
  alert_id: string
  rule_id: string
  metric_name: string
  current_value: number
  threshold: number
  level: string
  message: string
  timestamp: string
  resolved: boolean
  acknowledged: boolean
}

interface TestResult {
  suite_id: string
  suite_name: string
  total_tests: number
  passed_tests: number
  failed_tests: number
  success_rate: number
  execution_time: number
}

const SystemMonitoring = () => {
  const [activeTab, setActiveTab] = useState('overview')
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [loading, setLoading] = useState(false)

  // 模拟系统状态数据
  const generateMockSystemStatus = (): SystemStatus => {
    return {
      overall_status: 'excellent',
      system_score: 94.5,
      performance: {
        cpu_usage: 35.2,
        memory_usage: 68.7,
        disk_usage: 42.1
      },
      health_checks: {
        total_checks: 8,
        healthy_checks: 7,
        overall_health: 'healthy'
      },
      alerts: {
        active_alerts: 2,
        total_alerts_24h: 15,
        resolution_rate: 87.5
      },
      services: {
        api_service: 'online',
        database: 'online',
        cache: 'online',
        monitoring: 'online',
        prediction: 'online',
        risk_management: 'online',
        reporting: 'online',
        security: 'online'
      }
    }
  }

  // 模拟告警数据
  const generateMockAlerts = (): Alert[] => {
    return [
      {
        alert_id: 'ALERT_001',
        rule_id: 'memory_high',
        metric_name: 'memory_usage',
        current_value: 68.7,
        threshold: 85.0,
        level: 'warning',
        message: '内存使用率接近阈值',
        timestamp: new Date().toISOString(),
        resolved: false,
        acknowledged: false
      },
      {
        alert_id: 'ALERT_002',
        rule_id: 'api_slow',
        metric_name: 'api_response_time',
        current_value: 1.8,
        threshold: 2.0,
        level: 'warning',
        message: 'API响应时间较慢',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        resolved: false,
        acknowledged: true
      }
    ]
  }

  // 模拟测试结果
  const generateMockTestResults = (): TestResult[] => {
    return [
      {
        suite_id: 'unit_suite',
        suite_name: '单元测试套件',
        total_tests: 25,
        passed_tests: 23,
        failed_tests: 2,
        success_rate: 92.0,
        execution_time: 45.2
      },
      {
        suite_id: 'integration_suite',
        suite_name: '集成测试套件',
        total_tests: 18,
        passed_tests: 16,
        failed_tests: 2,
        success_rate: 88.9,
        execution_time: 120.5
      },
      {
        suite_id: 'api_suite',
        suite_name: 'API测试套件',
        total_tests: 32,
        passed_tests: 31,
        failed_tests: 1,
        success_rate: 96.9,
        execution_time: 78.3
      },
      {
        suite_id: 'performance_suite',
        suite_name: '性能测试套件',
        total_tests: 12,
        passed_tests: 11,
        failed_tests: 1,
        success_rate: 91.7,
        execution_time: 180.7
      }
    ]
  }

  useEffect(() => {
    // 初始化数据
    setSystemStatus(generateMockSystemStatus())
    setAlerts(generateMockAlerts())
    setTestResults(generateMockTestResults())

    // 定时更新数据
    const interval = setInterval(() => {
      setSystemStatus(generateMockSystemStatus())
    }, 30000) // 每30秒更新一次

    return () => clearInterval(interval)
  }, [])

  const handleOptimizeSystem = async () => {
    setLoading(true)
    // 模拟系统优化
    setTimeout(() => {
      setLoading(false)
      // 更新系统状态
      setSystemStatus(prev => prev ? {
        ...prev,
        system_score: Math.min(100, prev.system_score + 2.5),
        performance: {
          cpu_usage: Math.max(20, prev.performance.cpu_usage - 5),
          memory_usage: Math.max(40, prev.performance.memory_usage - 8),
          disk_usage: prev.performance.disk_usage
        }
      } : null)
    }, 3000)
  }

  const handleRunTests = async () => {
    setLoading(true)
    // 模拟测试运行
    setTimeout(() => {
      setLoading(false)
      setTestResults(generateMockTestResults())
    }, 5000)
  }

  const handleResolveAlert = (alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.alert_id === alertId 
        ? { ...alert, resolved: true }
        : alert
    ))
  }

  const handleAcknowledgeAlert = (alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.alert_id === alertId 
        ? { ...alert, acknowledged: true }
        : alert
    ))
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-status-success'
      case 'good': return 'text-status-info'
      case 'warning': return 'text-status-warning'
      case 'critical': return 'text-status-error'
      case 'online': return 'text-status-success'
      case 'offline': return 'text-status-error'
      case 'healthy': return 'text-status-success'
      case 'unhealthy': return 'text-status-error'
      default: return 'text-foreground-muted'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'excellent': return 'success'
      case 'good': return 'default'
      case 'warning': return 'warning'
      case 'critical': return 'destructive'
      case 'online': return 'success'
      case 'offline': return 'destructive'
      case 'healthy': return 'success'
      case 'unhealthy': return 'destructive'
      default: return 'default'
    }
  }

  const getAlertLevelColor = (level: string) => {
    switch (level) {
      case 'info': return 'default'
      case 'warning': return 'warning'
      case 'error': return 'destructive'
      case 'critical': return 'destructive'
      default: return 'default'
    }
  }

  const getUsageColor = (usage: number) => {
    if (usage > 90) return 'text-status-error'
    if (usage > 80) return 'text-status-warning'
    if (usage > 70) return 'text-status-info'
    return 'text-status-success'
  }

  const tabs = [
    { id: 'overview', label: '系统概览', icon: '📊' },
    { id: 'performance', label: '性能监控', icon: '⚡' },
    { id: 'alerts', label: '告警管理', icon: '🚨' },
    { id: 'testing', label: '自动化测试', icon: '🧪' },
    { id: 'optimization', label: '系统优化', icon: '🔧' }
  ]

  return (
    <div className="space-y-6">
      {/* 系统状态概览 */}
      <div className="page-section">
        {systemStatus && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="card-electric transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className={`text-2xl font-bold ${getStatusColor(systemStatus.overall_status)}`}>
                    {systemStatus.system_score.toFixed(1)}
                  </div>
                  <div className="text-sm text-foreground-muted">系统评分</div>
                </div>
                <Badge variant={getStatusBadge(systemStatus.overall_status)}>
                  {systemStatus.overall_status}
                </Badge>
              </div>
            </div>
          </Card>

          <Card className="card-electric transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-electric-cyan">
                    {systemStatus.alerts.active_alerts}
                  </div>
                  <div className="text-sm text-foreground-muted">活跃告警</div>
                </div>
                <div className="w-12 h-12 bg-electric-cyan/15 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🚨</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="card-electric transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-status-success">
                    {systemStatus.health_checks.healthy_checks}/{systemStatus.health_checks.total_checks}
                  </div>
                  <div className="text-sm text-foreground-muted">健康检查</div>
                </div>
                <div className="w-12 h-12 bg-status-success/15 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">💚</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="card-electric transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-electric-purple">
                    {Object.values(systemStatus.services).filter(s => s === 'online').length}
                  </div>
                  <div className="text-sm text-foreground-muted">在线服务</div>
                </div>
                <div className="w-12 h-12 bg-electric-purple/15 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🔧</span>
                </div>
              </div>
            </div>
          </Card>
          </div>
        )}
      </div>

      {/* 主要功能标签页 */}
      <div className="page-section">
        <Card className="card-electric">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="p-6">
          <TabsList className="grid w-full grid-cols-5">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="flex items-center space-x-2">
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="overview">
            {systemStatus && (
              <div className="space-y-6">
                <h3 className="text-xl font-semibold text-foreground">系统概览</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 性能指标 */}
                <Card className="card-electric">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-foreground mb-4">性能指标</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground-muted">CPU使用率:</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-background-tertiary rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                systemStatus.performance.cpu_usage > 80 ? 'bg-red-400' :
                                systemStatus.performance.cpu_usage > 60 ? 'bg-yellow-400' : 'bg-green-400'
                              }`}
                              style={{ width: `${systemStatus.performance.cpu_usage}%` }}
                            ></div>
                          </div>
                          <span className={`text-sm font-semibold ${getUsageColor(systemStatus.performance.cpu_usage)}`}>
                            {systemStatus.performance.cpu_usage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-foreground-muted">内存使用率:</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-background-tertiary rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                systemStatus.performance.memory_usage > 85 ? 'bg-red-400' :
                                systemStatus.performance.memory_usage > 70 ? 'bg-yellow-400' : 'bg-green-400'
                              }`}
                              style={{ width: `${systemStatus.performance.memory_usage}%` }}
                            ></div>
                          </div>
                          <span className={`text-sm font-semibold ${getUsageColor(systemStatus.performance.memory_usage)}`}>
                            {systemStatus.performance.memory_usage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-foreground-muted">磁盘使用率:</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-background-tertiary rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                systemStatus.performance.disk_usage > 90 ? 'bg-red-400' :
                                systemStatus.performance.disk_usage > 80 ? 'bg-yellow-400' : 'bg-green-400'
                              }`}
                              style={{ width: `${systemStatus.performance.disk_usage}%` }}
                            ></div>
                          </div>
                          <span className={`text-sm font-semibold ${getUsageColor(systemStatus.performance.disk_usage)}`}>
                            {systemStatus.performance.disk_usage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* 服务状态 */}
                <Card className="bg-background-tertiary border-border">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-foreground mb-4">服务状态</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(systemStatus.services).map(([service, status]) => (
                        <div key={service} className="flex items-center justify-between p-2 bg-background-tertiary rounded">
                          <span className="text-foreground-secondary text-sm capitalize">
                            {service.replace('_', ' ')}
                          </span>
                          <Badge variant={getStatusBadge(status)} className="text-xs">
                            {status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="performance">
            <div className="space-y-6">
              <h3 className="text-heading-3 text-foreground">性能监控</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-background-tertiary border-border">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-foreground mb-4">CPU使用率趋势</h4>
                    <div className="h-64 flex items-center justify-center text-foreground-muted">
                      <div className="text-center">
                        <div className="text-4xl mb-2">📈</div>
                        <p>CPU使用率实时监控图表</p>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card className="bg-background-tertiary border-border">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-foreground mb-4">内存使用率趋势</h4>
                    <div className="h-64 flex items-center justify-center text-foreground-muted">
                      <div className="text-center">
                        <div className="text-4xl mb-2">💾</div>
                        <p>内存使用率实时监控图表</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="alerts">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-heading-3 text-foreground">告警管理</h3>
                <Button variant="electric">
                  新建告警规则
                </Button>
              </div>

              <div className="space-y-4">
                {alerts.map((alert) => (
                  <Card key={alert.alert_id} className="bg-background-tertiary border-border">
                    <div className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <Badge variant={getAlertLevelColor(alert.level)}>
                              {alert.level}
                            </Badge>
                            <h4 className="text-lg font-medium text-foreground">
                              {alert.message}
                            </h4>
                            {alert.acknowledged && (
                              <Badge variant="default" className="text-xs">
                                已确认
                              </Badge>
                            )}
                            {alert.resolved && (
                              <Badge variant="success" className="text-xs">
                                已解决
                              </Badge>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-foreground-muted">指标:</span>
                              <div className="text-foreground-secondary">{alert.metric_name}</div>
                            </div>
                            <div>
                              <span className="text-foreground-muted">当前值:</span>
                              <div className="text-foreground-secondary">{alert.current_value}</div>
                            </div>
                            <div>
                              <span className="text-foreground-muted">阈值:</span>
                              <div className="text-foreground-secondary">{alert.threshold}</div>
                            </div>
                            <div>
                              <span className="text-foreground-muted">时间:</span>
                              <div className="text-foreground-secondary">
                                {new Date(alert.timestamp).toLocaleString('zh-CN')}
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {!alert.resolved && (
                          <div className="flex space-x-2 ml-4">
                            {!alert.acknowledged && (
                              <Button
                                onClick={() => handleAcknowledgeAlert(alert.alert_id)}
                                variant="default"
                                className="px-4"
                              >
                                确认
                              </Button>
                            )}
                            <Button
                              onClick={() => handleResolveAlert(alert.alert_id)}
                              variant="power"
                              className="px-4"
                            >
                              解决
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="testing">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-200">自动化测试</h3>
                <Button 
                  onClick={handleRunTests}
                  disabled={loading}
                  variant="electric"
                >
                  {loading ? '运行中...' : '运行所有测试'}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {testResults.map((result) => (
                  <Card key={result.suite_id} className="bg-slate-700/50 border-slate-600">
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-medium text-slate-200">
                          {result.suite_name}
                        </h4>
                        <Badge variant={result.success_rate >= 95 ? 'success' : result.success_rate >= 80 ? 'warning' : 'destructive'}>
                          {result.success_rate.toFixed(1)}%
                        </Badge>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-slate-400">总测试数:</span>
                          <span className="text-slate-300">{result.total_tests}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">通过:</span>
                          <span className="text-status-success">{result.passed_tests}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">失败:</span>
                          <span className="text-status-error">{result.failed_tests}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">执行时间:</span>
                          <span className="text-slate-300">{result.execution_time.toFixed(1)}s</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="optimization">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-200">系统优化</h3>
                <Button 
                  onClick={handleOptimizeSystem}
                  disabled={loading}
                  variant="electric"
                >
                  {loading ? '优化中...' : '执行系统优化'}
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-slate-700/50 border-slate-600">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-slate-200 mb-4">优化建议</h4>
                    <div className="space-y-3">
                      <div className="p-3 bg-electric-blue/10 border border-electric-blue/20 rounded">
                        <div className="text-electric-blue font-medium">数据库优化</div>
                        <div className="text-slate-300 text-sm">优化查询索引，提升响应速度</div>
                      </div>
                      <div className="p-3 bg-status-success/10 border border-status-success/20 rounded">
                        <div className="text-status-success font-medium">缓存优化</div>
                        <div className="text-foreground-secondary text-sm">调整缓存策略，提高命中率</div>
                      </div>
                      <div className="p-3 bg-status-warning/10 border border-status-warning/20 rounded">
                        <div className="text-status-warning font-medium">API优化</div>
                        <div className="text-foreground-secondary text-sm">启用压缩，减少响应时间</div>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card className="bg-background-tertiary border-border">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-foreground mb-4">优化历史</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-2 bg-background-tertiary rounded">
                        <span className="text-foreground-secondary text-sm">数据库连接池优化</span>
                        <span className="text-status-success text-sm">+15% 性能</span>
                      </div>
                      <div className="flex items-center justify-between p-2 bg-background-tertiary rounded">
                        <span className="text-foreground-secondary text-sm">缓存策略调整</span>
                        <span className="text-status-success text-sm">+8% 命中率</span>
                      </div>
                      <div className="flex items-center justify-between p-2 bg-background-tertiary rounded">
                        <span className="text-foreground-secondary text-sm">API响应优化</span>
                        <span className="text-status-success text-sm">-25% 响应时间</span>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
        </Card>
      </div>
    </div>
  )
}

export default SystemMonitoring
