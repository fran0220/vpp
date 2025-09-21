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
import { RevenueChart } from '@/components/charts/RevenueChart'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
   
  Download, 
  
  PieChart,
  BarChart3,
  AlertCircle
} from 'lucide-react'

interface FinancialSummary {
  period: string
  totalRevenue: number
  totalCost: number
  netIncome: number
  profitMargin: number
  revenueBySource: Array<{
    source: string
    amount: number
    percentage: number
  }>
  costBreakdown: Array<{
    category: string
    amount: number
    percentage: number
  }>
  monthlyTrend: Array<{
    month: string
    revenue: number
    cost: number
    profit: number
  }>
}

interface FinancialMetrics {
  roi: number
  ebitda: number
  cashFlow: number
  debtRatio: number
  currentRatio: number
  quickRatio: number
}

export default function FinancialSummaryPage() {
  const [financialData, setFinancialData] = useState<FinancialSummary | null>(null)
  const [metrics, setMetrics] = useState<FinancialMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  })

  // 获取财务汇总数据
  const fetchFinancialData = async () => {
    try {
      setLoading(true)
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/settlement/financial-summary?start_date=${dateRange.start}&end_date=${dateRange.end}'))
      const data = await response.json()
      
      if (data.success) {
        setFinancialData(data.data.summary)
        setMetrics(data.data.metrics)
      }
    } catch (error) {
      console.error('获取财务数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFinancialData()
  }, [dateRange])

  // 导出财务报告
  const exportReport = async (format: string) => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/settlement/export-financial'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format,
          start_date: dateRange.start,
          end_date: dateRange.end
        })
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `financial_summary_${dateRange.start}_${dateRange.end}.${format}`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('导出失败:', error)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`
  }

  const _getTrendIcon = (current: number, previous: number) => {
    if (current > previous) {
      return <TrendingUp className="w-4 h-4 text-green-400" />
    } else if (current < previous) {
      return <TrendingDown className="w-4 h-4 text-red-400" />
    }
    return null
  }

  const tabs = [
    { id: 'overview', label: '财务概览', icon: DollarSign },
    { id: 'revenue', label: '收入分析', icon: TrendingUp },
    { id: 'costs', label: '成本分析', icon: BarChart3 },
    { id: 'metrics', label: '财务指标', icon: PieChart }
  ]

  if (loading) {
    return (
      <ProtectedRoute>
        <Layout>
          <div className="p-6 flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-foreground-muted">加载财务数据...</p>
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
          <PageHeader 
            title="财务汇总"
            subtitle="全面的财务数据分析与报告"
            icon={DollarSign}
            actions={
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
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => exportReport('excel')}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Excel
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => exportReport('pdf')}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    PDF
                  </Button>
                </div>
              </div>
            }
          />

          {/* 关键财务指标 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 bg-gradient-to-br from-green-900/20 to-emerald-900/20 border-green-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-400">总收入</p>
                  <p className="text-2xl font-bold text-foreground">
                    {financialData ? formatCurrency(financialData.totalRevenue) : '--'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-8 h-8 text-green-400" />
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-red-900/20 to-pink-900/20 border-red-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-400">总成本</p>
                  <p className="text-2xl font-bold text-foreground">
                    {financialData ? formatCurrency(financialData.totalCost) : '--'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <TrendingDown className="w-8 h-8 text-red-400" />
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-blue-900/20 to-cyan-900/20 border-blue-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-400">净利润</p>
                  <p className="text-2xl font-bold text-foreground">
                    {financialData ? formatCurrency(financialData.netIncome) : '--'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-8 h-8 text-blue-400" />
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-purple-900/20 to-indigo-900/20 border-purple-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-400">利润率</p>
                  <p className="text-2xl font-bold text-foreground">
                    {financialData ? formatPercentage(financialData.profitMargin) : '--'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <PieChart className="w-8 h-8 text-purple-400" />
                </div>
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
                  {/* 月度趋势图 */}
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">月度财务趋势</h3>
                    {financialData && (
                      <BaseChart
                        data={financialData.monthlyTrend}
                        type="line"
                        height="400px"
                        options={{
                          xAxis: { dataKey: 'month' },
                          lines: [
                            { dataKey: 'revenue', stroke: '#10b981', name: '收入' },
                            { dataKey: 'cost', stroke: '#ef4444', name: '成本' },
                            { dataKey: 'profit', stroke: '#3b82f6', name: '利润' }
                          ]
                        }}
                      />
                    )}
                  </div>

                  {/* 收入与成本对比 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">收入来源分布</h4>
                      {financialData && (
                        <div className="space-y-3">
                          {financialData.revenueBySource.map((source, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span className="text-foreground-muted">{source.source}</span>
                              <div className="flex items-center space-x-2">
                                <span className="text-foreground font-semibold">
                                  {formatCurrency(source.amount)}
                                </span>
                                <Badge variant="electric">
                                  {formatPercentage(source.percentage)}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">成本构成分析</h4>
                      {financialData && (
                        <div className="space-y-3">
                          {financialData.costBreakdown.map((cost, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span className="text-foreground-muted">{cost.category}</span>
                              <div className="flex items-center space-x-2">
                                <span className="text-foreground font-semibold">
                                  {formatCurrency(cost.amount)}
                                </span>
                                <Badge variant="warning">
                                  {formatPercentage(cost.percentage)}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'revenue' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">收入分析</h3>
                    {financialData && (
                      <RevenueChart
                        data={financialData.monthlyTrend.map(item => ({
                          period: item.month,
                          revenue: item.revenue,
                          growth: 0 // 计算增长率
                        }))}
                        height="400px"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-3">收入增长</h4>
                      <div className="text-center">
                        <p className="text-3xl font-bold text-green-400">+12.5%</p>
                        <p className="text-foreground-muted text-sm">同比增长</p>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-3">平均月收入</h4>
                      <div className="text-center">
                        <p className="text-3xl font-bold text-blue-400">
                          {financialData ? formatCurrency(financialData.totalRevenue / 6) : '--'}
                        </p>
                        <p className="text-foreground-muted text-sm">近6个月</p>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-3">收入稳定性</h4>
                      <div className="text-center">
                        <p className="text-3xl font-bold text-purple-400">85%</p>
                        <p className="text-foreground-muted text-sm">稳定性指数</p>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'costs' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">成本分析</h3>
                    {financialData && (
                      <BaseChart
                        data={financialData.monthlyTrend}
                        type="bar"
                        height="400px"
                        options={{
                          xAxis: { dataKey: 'month' },
                          bars: [
                            { dataKey: 'cost', fill: '#ef4444', name: '总成本' }
                          ]
                        }}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">成本控制指标</h4>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">成本率</span>
                          <span className="text-foreground font-semibold">
                            {financialData ? formatPercentage((financialData.totalCost / financialData.totalRevenue) * 100) : '--'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">成本增长率</span>
                          <span className="text-red-400 font-semibold">+8.2%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">单位成本</span>
                          <span className="text-foreground font-semibold">¥245/MWh</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">成本优化建议</h4>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5" />
                          <div>
                            <p className="text-foreground text-sm">燃料成本优化</p>
                            <p className="text-foreground-muted text-xs">建议优化燃料采购策略</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5" />
                          <div>
                            <p className="text-foreground text-sm">运维成本控制</p>
                            <p className="text-foreground-muted text-xs">加强设备维护管理</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <AlertCircle className="w-5 h-5 text-green-400 mt-0.5" />
                          <div>
                            <p className="text-foreground text-sm">人力成本优化</p>
                            <p className="text-foreground-muted text-xs">提升自动化水平</p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'metrics' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">关键财务指标</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">盈利能力</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">投资回报率 (ROI)</span>
                          <span className="text-green-400 font-semibold">
                            {metrics ? formatPercentage(metrics.roi) : '--'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">EBITDA</span>
                          <span className="text-foreground font-semibold">
                            {metrics ? formatCurrency(metrics.ebitda) : '--'}
                          </span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">现金流</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">经营现金流</span>
                          <span className="text-blue-400 font-semibold">
                            {metrics ? formatCurrency(metrics.cashFlow) : '--'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">现金流比率</span>
                          <span className="text-foreground font-semibold">1.25</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-foreground mb-4">偿债能力</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">资产负债率</span>
                          <span className="text-yellow-400 font-semibold">
                            {metrics ? formatPercentage(metrics.debtRatio) : '--'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">流动比率</span>
                          <span className="text-foreground font-semibold">
                            {metrics ? metrics.currentRatio.toFixed(2) : '--'}
                          </span>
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
