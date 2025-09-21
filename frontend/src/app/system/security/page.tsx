'use client'

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  Shield, 
  Lock, 
  Eye, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  
  FileText,
  Users,
  Activity,
  Settings,
  Download
} from 'lucide-react'

interface SecurityEvent {
  id: string
  type: 'login' | 'access' | 'data_export' | 'config_change' | 'security_violation'
  severity: 'low' | 'medium' | 'high' | 'critical'
  user: string
  action: string
  resource: string
  timestamp: string
  ip: string
  status: 'success' | 'failed' | 'blocked'
  details: string
}

interface ComplianceCheck {
  id: string
  category: string
  name: string
  description: string
  status: 'compliant' | 'non_compliant' | 'warning'
  lastChecked: string
  nextCheck: string
  requirements: string[]
  evidence: string[]
}

interface SecurityMetrics {
  totalEvents: number
  criticalEvents: number
  blockedAttempts: number
  complianceScore: number
  vulnerabilities: number
  lastAudit: string
  eventTrend: Array<{
    date: string
    events: number
    blocked: number
  }>
}

export default function SecurityCompliancePage() {
  const [events, setEvents] = useState<SecurityEvent[]>([])
  const [compliance, setCompliance] = useState<ComplianceCheck[]>([])
  const [metrics, setMetrics] = useState<SecurityMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [eventFilter, setEventFilter] = useState({
    type: 'all',
    severity: 'all',
    status: 'all',
    dateRange: 7
  })

  // 获取安全事件
  const fetchSecurityEvents = useCallback(async () => {
    try {
      const _params = new URLSearchParams({
        days: eventFilter.dateRange.toString(),
        ...(eventFilter.type !== 'all' && { type: eventFilter.type }),
        ...(eventFilter.severity !== 'all' && { severity: eventFilter.severity }),
        ...(eventFilter.status !== 'all' && { status: eventFilter.status })
      })

      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/security/events?${params}'))
      const data = await response.json()
      
      if (data.success) {
        setEvents(data.data.events)
        setMetrics(data.data.metrics)
      }
    } catch (error) {
      console.error('获取安全事件失败:', error)
    }
  }, [eventFilter])

  // 获取合规检查
  const fetchComplianceChecks = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/security/compliance'))
      const data = await response.json()
      
      if (data.success) {
        setCompliance(data.data.checks)
      }
    } catch (error) {
      console.error('获取合规检查失败:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  // 执行合规检查
  const runComplianceCheck = async (checkId?: string) => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/security/compliance/run'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ check_id: checkId })
      })
      
      if (response.ok) {
        await fetchComplianceChecks()
      }
    } catch (error) {
      console.error('执行合规检查失败:', error)
    }
  }

  useEffect(() => {
    fetchSecurityEvents()
    fetchComplianceChecks()
  }, [fetchSecurityEvents, fetchComplianceChecks])

  const getSeverityBadge = (severity: string) => {
    const severityConfig = {
      low: { variant: 'success' as const, label: '低' },
      medium: { variant: 'warning' as const, label: '中' },
      high: { variant: 'destructive' as const, label: '高' },
      critical: { variant: 'destructive' as const, label: '严重' }
    }
    
    const config = severityConfig[severity as keyof typeof severityConfig] || severityConfig.low
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-400" />
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />
      case 'blocked':
        return <Shield className="w-4 h-4 text-yellow-400" />
      default:
        return <AlertTriangle className="w-4 h-4 text-foreground-muted" />
    }
  }

  const getComplianceIcon = (status: string) => {
    switch (status) {
      case 'compliant':
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case 'non_compliant':
        return <XCircle className="w-5 h-5 text-red-400" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />
      default:
        return <AlertTriangle className="w-5 h-5 text-foreground-muted" />
    }
  }

  const getEventTypeIcon = (type: string) => {
    const typeIcons = {
      login: Users,
      access: Eye,
      data_export: Download,
      config_change: Settings,
      security_violation: Shield
    }
    
    const IconComponent = typeIcons[type as keyof typeof typeIcons] || Activity
    return <IconComponent className="w-4 h-4" />
  }

  const tabs = [
    { id: 'overview', label: '安全概览', icon: Shield },
    { id: 'events', label: '安全事件', icon: Activity },
    { id: 'compliance', label: '合规检查', icon: FileText },
    { id: 'audit', label: '审计报告', icon: Eye }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="flex justify-end mb-spacing-lg">
            <div className="flex items-center gap-spacing-sm">
              <Button variant="outline" onClick={() => runComplianceCheck()}>
                <Shield className="w-4 h-4 mr-2" /> 全面检查
              </Button>
              <Button variant="electric" onClick={() => {}}>
                <Download className="w-4 h-4 mr-2" /> 导出报告
              </Button>
            </div>
          </div>

          {/* 安全指标概览 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 bg-gradient-to-br from-green-900/20 to-emerald-900/20 border-green-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-400">合规分数</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics?.complianceScore || 0}%
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-red-900/20 to-pink-900/20 border-red-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-400">严重事件</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics?.criticalEvents || 0}
                  </p>
                </div>
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-yellow-900/20 to-orange-900/20 border-yellow-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-yellow-400">阻止攻击</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics?.blockedAttempts || 0}
                  </p>
                </div>
                <Shield className="w-8 h-8 text-yellow-400" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-blue-900/20 to-cyan-900/20 border-blue-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-400">安全漏洞</p>
                  <p className="text-2xl font-bold text-foreground">
                    {metrics?.vulnerabilities || 0}
                  </p>
                </div>
                <Lock className="w-8 h-8 text-blue-400" />
              </div>
            </Card>
          </div>

          {/* 标签页内容 */}
          <Card className="p-6">
            <CustomTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            <div className="mt-6">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* 安全趋势图 */}
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">安全事件趋势</h3>
                    {metrics && (
                      <BaseChart
                        data={metrics.eventTrend}
                        type="line"
                        height="300px"
                        options={{
                          xAxis: { dataKey: 'date' },
                          lines: [
                            { dataKey: 'events', stroke: '#3b82f6', name: '总事件' },
                            { dataKey: 'blocked', stroke: '#ef4444', name: '阻止事件' }
                          ]
                        }}
                      />
                    )}
                  </div>

                  {/* 安全状态概览 */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">访问控制</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">多因素认证</span>
                          <CheckCircle className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">密码策略</span>
                          <CheckCircle className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">会话管理</span>
                          <AlertTriangle className="w-5 h-5 text-yellow-400" />
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">数据保护</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">数据加密</span>
                          <CheckCircle className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">备份策略</span>
                          <CheckCircle className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">数据脱敏</span>
                          <XCircle className="w-5 h-5 text-red-400" />
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">网络安全</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">防火墙</span>
                          <CheckCircle className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">入侵检测</span>
                          <CheckCircle className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-foreground-muted">DDoS防护</span>
                          <AlertTriangle className="w-5 h-5 text-yellow-400" />
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'events' && (
                <div className="space-y-6">
                  {/* 事件筛选 */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <select
                      value={eventFilter.type}
                      onChange={(e) => setEventFilter(prev => ({ ...prev, type: e.target.value }))}
                      className="px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                    >
                      <option value="all">全部类型</option>
                      <option value="login">登录事件</option>
                      <option value="access">访问事件</option>
                      <option value="data_export">数据导出</option>
                      <option value="config_change">配置变更</option>
                      <option value="security_violation">安全违规</option>
                    </select>

                    <select
                      value={eventFilter.severity}
                      onChange={(e) => setEventFilter(prev => ({ ...prev, severity: e.target.value }))}
                      className="px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                    >
                      <option value="all">全部严重程度</option>
                      <option value="low">低</option>
                      <option value="medium">中</option>
                      <option value="high">高</option>
                      <option value="critical">严重</option>
                    </select>

                    <select
                      value={eventFilter.status}
                      onChange={(e) => setEventFilter(prev => ({ ...prev, status: e.target.value }))}
                      className="px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                    >
                      <option value="all">全部状态</option>
                      <option value="success">成功</option>
                      <option value="failed">失败</option>
                      <option value="blocked">阻止</option>
                    </select>

                    <select
                      value={eventFilter.dateRange}
                      onChange={(e) => setEventFilter(prev => ({ ...prev, dateRange: parseInt(e.target.value) }))}
                      className="px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                    >
                      <option value={1}>近1天</option>
                      <option value={7}>近7天</option>
                      <option value={30}>近30天</option>
                      <option value={90}>近90天</option>
                    </select>
                  </div>

                  {/* 安全事件列表 */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-800">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            事件类型
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            用户
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            操作
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            资源
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            严重程度
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            状态
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            IP地址
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                            时间
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                        {events.map((event) => (
                          <tr key={event.id} className="hover:bg-gray-800">
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-2">
                                {getEventTypeIcon(event.type)}
                                <span className="text-sm text-foreground-muted">{event.type}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-white font-medium">
                              {event.user}
                            </td>
                            <td className="px-6 py-4 text-sm text-foreground-muted">
                              {event.action}
                            </td>
                            <td className="px-6 py-4 text-sm text-foreground-muted">
                              {event.resource}
                            </td>
                            <td className="px-6 py-4">
                              {getSeverityBadge(event.severity)}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-1">
                                {getStatusIcon(event.status)}
                                <span className="text-sm text-foreground-muted capitalize">{event.status}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-foreground-muted">
                              {event.ip}
                            </td>
                            <td className="px-6 py-4 text-sm text-foreground-muted">
                              {new Date(event.timestamp).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'compliance' && (
                <div className="space-y-6">
                  {loading ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                        <p className="text-foreground-muted">检查合规状态...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {compliance.map((check) => (
                        <Card key={check.id} className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3 flex-1">
                              {getComplianceIcon(check.status)}
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <h4 className="text-lg font-semibold text-white">{check.name}</h4>
                                  <Badge variant="electric">{check.category}</Badge>
                                </div>
                                <p className="text-foreground-muted mb-3">{check.description}</p>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <span className="text-foreground-muted">最后检查: </span>
                                    <span className="text-white">{new Date(check.lastChecked).toLocaleString()}</span>
                                  </div>
                                  <div>
                                    <span className="text-foreground-muted">下次检查: </span>
                                    <span className="text-white">{new Date(check.nextCheck).toLocaleDateString()}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => runComplianceCheck(check.id)}
                            >
                              <Shield className="w-4 h-4 mr-1" />
                              检查
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'audit' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-white mb-4">审计报告</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-4">最近审计结果</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">审计日期</span>
                          <span className="text-white">{metrics?.lastAudit ? new Date(metrics.lastAudit).toLocaleDateString() : '--'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">合规项目</span>
                          <span className="text-green-400 font-semibold">
                            {compliance.filter(c => c.status === 'compliant').length}/{compliance.length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">发现问题</span>
                          <span className="text-red-400 font-semibold">
                            {compliance.filter(c => c.status === 'non_compliant').length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">待改进项</span>
                          <span className="text-yellow-400 font-semibold">
                            {compliance.filter(c => c.status === 'warning').length}
                          </span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-4">审计建议</h4>
                      <div className="space-y-3">
                        <div className="p-3 bg-red-900/20 border border-red-500/20 rounded-lg">
                          <p className="text-red-400 font-semibold mb-1">高优先级</p>
                          <p className="text-foreground-muted text-sm">完善数据脱敏机制</p>
                        </div>
                        <div className="p-3 bg-yellow-900/20 border border-yellow-500/20 rounded-lg">
                          <p className="text-yellow-400 font-semibold mb-1">中优先级</p>
                          <p className="text-foreground-muted text-sm">优化会话管理策略</p>
                        </div>
                        <div className="p-3 bg-blue-900/20 border border-blue-500/20 rounded-lg">
                          <p className="text-blue-400 font-semibold mb-1">低优先级</p>
                          <p className="text-foreground-muted text-sm">增强DDoS防护能力</p>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
