'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  AlertTriangle, 
  TrendingUp, 
   
  Target, 
  Download, 
  
  BarChart3,
  PieChart,
  Activity,
  DollarSign
} from 'lucide-react'

interface DeviationRecord {
  id: string
  unitId: string
  unitName: string
  tradingDate: string
  plannedOutput: number
  actualOutput: number
  deviation: number
  deviationRate: number
  penalty: number
  reason: string
  severity: 'low' | 'medium' | 'high' | 'critical'
}

interface DeviationAnalysis {
  totalDeviation: number
  totalPenalty: number
  avgDeviationRate: number
  deviationTrend: Array<{
    date: string
    positive: number
    negative: number
    penalty: number
  }>
  unitPerformance: Array<{
    unitId: string
    unitName: string
    avgDeviation: number
    totalPenalty: number
    frequency: number
  }>
  reasonAnalysis: Array<{
    reason: string
    count: number
    percentage: number
    totalPenalty: number
  }>
}

export default function DeviationAnalysisPage() {
  const [deviationData, setDeviationData] = useState<DeviationAnalysis | null>(null)
  const [records, setRecords] = useState<DeviationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  })
  const [severityFilter, setSeverityFilter] = useState<string>('all')

  // 获取偏差分析数据
  const fetchDeviationData = async () => {
    try {
      setLoading(true)
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/settlement/deviation-analysis?start_date=${dateRange.start}&end_date=${dateRange.end}&severity=${severityFilter}'))
      const data = await response.json()
      
      if (data.success) {
        setDeviationData(data.data.analysis)
        setRecords(data.data.records)
      }
    } catch (error) {
      console.error('获取偏差分析数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDeviationData()
  }, [dateRange, severityFilter])

  // 导出偏差报告
  const exportReport = async () => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/settlement/export-deviation'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_date: dateRange.start,
          end_date: dateRange.end,
          severity: severityFilter
        })
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `deviation_analysis_${dateRange.start}_${dateRange.end}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('导出失败:', error)
    }
  }

  const getSeverityBadge = (severity: string) => {
    const severityConfig = {
      low: { label: '轻微', variant: 'success' as const },
      medium: { label: '中等', variant: 'warning' as const },
      high: { label: '严重', variant: 'destructive' as const },
      critical: { label: '极严重', variant: 'destructive' as const }
    }
    
    const config = severityConfig[severity as keyof typeof severityConfig] || severityConfig.low
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const formatPercentage = (value: number) => {
    return `${value.toFixed(2)}%`
  }

  const tabs = [
    { id: 'overview', label: '偏差概览', icon: BarChart3 },
    { id: 'trend', label: '趋势分析', icon: TrendingUp },
    { id: 'units', label: '机组分析', icon: Target },
    { id: 'reasons', label: '原因分析', icon: PieChart }
  ]

  if (loading) {
    return (
      <ProtectedRoute>
        <Layout>
          <div className="p-6 flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-electric-blue mx-auto mb-4"></div>
              <p className="text-foreground-muted">加载偏差分析数据...</p>
            </div>
          </div>
        </Layout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 页面标题 */}
          <div className="page-section">
            <div className="page-header">
            <div>
              <h1 className="page-title text-gradient-electric">
                偏差分析
              </h1>
              <p className="page-subtitle">电力交易偏差监控与惩罚分析</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="w-40"
                />
                <span className="text-foreground-muted">至</span>
                <Input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="w-40"
                />
              </div>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
              >
                <option value="all">全部严重程度</option>
                <option value="low">轻微</option>
                <option value="medium">中等</option>
                <option value="high">严重</option>
                <option value="critical">极严重</option>
              </select>
              <Button
                variant="electric"
                onClick={exportReport}
              >
                <Download className="w-4 h-4 mr-2" />
                导出报告
              </Button>
            </div>
            </div>
          </div>

          {/* 关键指标 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 bg-gradient-to-br from-red-900/20 to-orange-900/20 border-red-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-status-error">总偏差量</p>
                  <p className="text-2xl font-bold text-foreground">
                    {deviationData ? Math.abs(deviationData.totalDeviation).toFixed(1) : '--'} MW
                  </p>
                </div>
                <AlertTriangle className="w-8 h-8 text-status-error" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-yellow-900/20 to-orange-900/20 border-yellow-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-status-warning">总惩罚金额</p>
                  <p className="text-2xl font-bold text-foreground">
                    {deviationData ? formatCurrency(deviationData.totalPenalty) : '--'}
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-status-warning" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-blue-900/20 to-purple-900/20 border-blue-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-electric-blue">平均偏差率</p>
                  <p className="text-2xl font-bold text-foreground">
                    {deviationData ? formatPercentage(deviationData.avgDeviationRate) : '--'}
                  </p>
                </div>
                <Target className="w-8 h-8 text-electric-blue" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-green-900/20 to-teal-900/20 border-green-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-status-success">偏差记录数</p>
                  <p className="text-2xl font-bold text-foreground">{records.length}</p>
                </div>
                <Activity className="w-8 h-8 text-status-success" />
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
                  {/* 偏差记录表格 */}
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">最新偏差记录</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-background-tertiary">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              机组
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              交易日期
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              计划出力
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              实际出力
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              偏差
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              偏差率
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              惩罚金额
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              严重程度
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {records.slice(0, 10).map((record) => (
                            <tr key={record.id} className="hover:bg-background-tertiary">
                              <td className="px-4 py-3">
                                <div>
                                  <div className="text-sm font-medium text-foreground">{record.unitName}</div>
                                  <div className="text-sm text-foreground-muted">{record.unitId}</div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm text-foreground-muted">
                                {new Date(record.tradingDate).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-3 text-sm text-foreground-muted">
                                {record.plannedOutput.toFixed(1)} MW
                              </td>
                              <td className="px-4 py-3 text-sm text-foreground-muted">
                                {record.actualOutput.toFixed(1)} MW
                              </td>
                              <td className="px-4 py-3">
                                <div className={`text-sm font-medium ${
                                  record.deviation > 0 ? 'text-status-error' : 'text-electric-blue'
                                }`}>
                                  {record.deviation > 0 ? '+' : ''}{record.deviation.toFixed(1)} MW
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm text-foreground-muted">
                                {formatPercentage(Math.abs(record.deviationRate))}
                              </td>
                              <td className="px-4 py-3 text-sm text-status-error font-medium">
                                {formatCurrency(record.penalty)}
                              </td>
                              <td className="px-4 py-3">
                                {getSeverityBadge(record.severity)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'trend' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">偏差趋势分析</h3>
                    {deviationData && (
                      <BaseChart
                        data={deviationData.deviationTrend}
                        type="line"
                        height="400px"
                        options={{
                          xAxis: { dataKey: 'date' },
                          lines: [
                            { dataKey: 'positive', stroke: '#ef4444', name: '正偏差' },
                            { dataKey: 'negative', stroke: '#3b82f6', name: '负偏差' },
                            { dataKey: 'penalty', stroke: '#f59e0b', name: '惩罚金额' }
                          ]
                        }}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-3">偏差趋势</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">正偏差频率</span>
                          <span className="text-red-400 font-semibold">65%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">负偏差频率</span>
                          <span className="text-blue-400 font-semibold">35%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">偏差改善率</span>
                          <span className="text-green-400 font-semibold">-12%</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-3">惩罚趋势</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">月均惩罚</span>
                          <span className="text-yellow-400 font-semibold">¥125,000</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">惩罚增长率</span>
                          <span className="text-red-400 font-semibold">+8%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">单次最高惩罚</span>
                          <span className="text-red-400 font-semibold">¥25,000</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-3">预测分析</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">下月预测偏差</span>
                          <span className="text-orange-400 font-semibold">±3.2%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">预测惩罚金额</span>
                          <span className="text-yellow-400 font-semibold">¥135,000</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">风险等级</span>
                          <Badge variant="warning">中等</Badge>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'units' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">机组偏差表现</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {deviationData?.unitPerformance.map((unit, index) => (
                      <Card key={index} className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-semibold text-foreground">{unit.unitName}</h4>
                          <Badge variant={unit.avgDeviation > 5 ? 'destructive' : unit.avgDeviation > 2 ? 'warning' : 'success'}>
                            {unit.avgDeviation.toFixed(1)}% 平均偏差
                          </Badge>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">偏差频次</span>
                            <span className="text-foreground font-semibold">{unit.frequency} 次</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">累计惩罚</span>
                            <span className="text-red-400 font-semibold">{formatCurrency(unit.totalPenalty)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">表现评级</span>
                            <Badge variant={unit.avgDeviation > 5 ? 'destructive' : unit.avgDeviation > 2 ? 'warning' : 'success'}>
                              {unit.avgDeviation > 5 ? '需改进' : unit.avgDeviation > 2 ? '一般' : '良好'}
                            </Badge>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'reasons' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">偏差原因分析</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">原因分布</h4>
                      {deviationData && (
                        <div className="space-y-3">
                          {deviationData.reasonAnalysis.map((reason, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-background-tertiary rounded-lg">
                              <div>
                                <span className="text-foreground font-medium">{reason.reason}</span>
                                <span className="text-foreground-muted text-sm ml-2">({reason.count} 次)</span>
                              </div>
                              <div className="text-right">
                                <div className="text-foreground font-semibold">{formatPercentage(reason.percentage)}</div>
                                <div className="text-red-400 text-sm">{formatCurrency(reason.totalPenalty)}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">改进建议</h4>
                      <div className="space-y-4">
                        <div className="p-4 bg-blue-900/20 border border-blue-500/20 rounded-lg">
                          <h5 className="text-blue-400 font-semibold mb-2">设备维护</h5>
                          <p className="text-foreground-muted text-sm">加强设备预防性维护，减少设备故障导致的偏差</p>
                        </div>
                        <div className="p-4 bg-green-900/20 border border-green-500/20 rounded-lg">
                          <h5 className="text-green-400 font-semibold mb-2">预测优化</h5>
                          <p className="text-foreground-muted text-sm">提升负荷预测精度，优化发电计划制定</p>
                        </div>
                        <div className="p-4 bg-yellow-900/20 border border-yellow-500/20 rounded-lg">
                          <h5 className="text-yellow-400 font-semibold mb-2">运行管理</h5>
                          <p className="text-foreground-muted text-sm">完善运行管理制度，提高操作人员技能水平</p>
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
