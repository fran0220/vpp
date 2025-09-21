'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import PageHeader from '@/components/shared/PageHeader'
// 移除shadcn/ui组件导入，使用标准CSS类和共享组件
import { StatusBadge } from '@/components/shared'
import { 
  Calculator, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  FileText, 
  Download,
  Eye,
  BarChart3
} from 'lucide-react'

interface FinancialData {
  period: string
  revenue: {
    total: number
    energy: number
    ancillary: number
    growth: number
  }
  costs: {
    total: number
    fuel: number
    operation: number
    maintenance: number
  }
  profit: {
    gross: number
    margin: number
  }
}

interface SettlementReport {
  id: string
  period: string
  revenue: number
  status: 'completed' | 'pending' | 'draft'
  generatedAt: string
}

export default function SettlementPage() {
  const [selectedPeriod, setSelectedPeriod] = useState('2025年06月')
  const [reports, setReports] = useState<SettlementReport[]>([])
  const [financialData, setFinancialData] = useState<FinancialData | null>(null)
  const [selectedReport, setSelectedReport] = useState<SettlementReport | null>(null)

  // 模拟数据
  useEffect(() => {
    setFinancialData({
      period: '2025年06月',
      revenue: {
        total: 5483672.63,
        energy: 4661121.74,
        ancillary: 822550.89,
        growth: 8.2
      },
      costs: {
        total: 4213913.85,
        fuel: 2528343.31,
        operation: 1053478.46,
        maintenance: 632087.08
      },
      profit: {
        gross: 1269758.78,
        margin: 23.2
      }
    })

    setReports([
      { id: '1', period: '2025年', revenue: 71345715.64, status: 'pending', generatedAt: '2025-06-24' },
      { id: '2', period: '2025年05月', revenue: 6684352.49, status: 'pending', generatedAt: '2025-05-31' },
      { id: '3', period: '2025年04月', revenue: 6537910.11, status: 'completed', generatedAt: '2025-04-30' },
      { id: '4', period: '2025年03月', revenue: 5352327.3, status: 'pending', generatedAt: '2025-03-31' },
      { id: '5', period: '2025年02月', revenue: 4893246.87, status: 'completed', generatedAt: '2025-02-28' }
    ])
  }, [])

  const formatCurrency = (amount: number) => {
    return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`
  }

  const getStatusBadge = (status: string) => {
    return (
      <StatusBadge 
        status={status}
        customConfig={{
          completed: { label: '已完成', className: 'badge-success' },
          pending: { label: '处理中', className: 'badge-warning' },
          draft: { label: '草稿', className: 'badge-neutral' }
        }}
      />
    )
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="page-section">
            <PageHeader 
              title="结算中心"
              subtitle="电力交易结算报告与财务分析"
              icon={Calculator}
            />
          </div>

          {/* 财务汇总概览 */}
          <div className="page-section">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground">财务汇总</h2>
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="form-input w-40"
                >
                  <option value="2025年06月">本月</option>
                  <option value="2025年05月">上月</option>
                  <option value="2025年">本年</option>
                </select>
              </div>
              
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-foreground">{selectedPeriod}</h3>
              </div>
            </div>

            {/* 收入概览 */}
            <div className="mb-8">
              <h3 className="text-md font-medium text-foreground-muted mb-4">收入概览</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="card-electric">
                  <div className="card-content-standard">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-foreground-muted">总收入</p>
                        <p className="text-2xl font-bold text-foreground">
                          {financialData ? formatCurrency(financialData.revenue.total) : '--'}
                        </p>
                        {financialData && (
                          <div className="flex items-center mt-1">
                            <TrendingUp className="w-3 h-3 text-foreground-muted mr-1" />
                            <span className="text-sm text-foreground-muted">
                              {financialData.revenue.growth}% 同比增长
                            </span>
                          </div>
                        )}
                      </div>
                      <DollarSign className="w-8 h-8 text-foreground-muted" />
                    </div>
                  </div>
                </div>

                <div className="card-electric">
                  <div className="card-content-standard">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-foreground-muted">电能收入</p>
                        <p className="text-xl font-bold text-foreground">
                          {financialData ? formatCurrency(financialData.revenue.energy) : '--'}
                        </p>
                      </div>
                      <BarChart3 className="w-8 h-8 text-foreground-muted" />
                    </div>
                  </div>
                </div>

                <div className="card-electric">
                  <div className="card-content-standard">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-foreground-muted">辅助服务</p>
                        <p className="text-xl font-bold text-foreground">
                          {financialData ? formatCurrency(financialData.revenue.ancillary) : '--'}
                        </p>
                      </div>
                      <TrendingUp className="w-8 h-8 text-foreground-muted" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 成本分析 */}
            <div className="mb-8">
              <h3 className="text-md font-medium text-foreground-muted mb-4">成本分析</h3>
              <div className="card-electric">
                <div className="card-content-standard">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm text-foreground-muted">总成本</p>
                      <p className="text-2xl font-bold text-foreground">
                        {financialData ? formatCurrency(financialData.costs.total) : '--'}
                      </p>
                    </div>
                    <TrendingDown className="w-8 h-8 text-foreground-muted" />
                  </div>
                  
                  {financialData && (
                    <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
                      <div className="text-center">
                        <p className="text-xs text-foreground-muted">燃料成本</p>
                        <p className="text-sm font-medium text-foreground">
                          {formatCurrency(financialData.costs.fuel)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-foreground-muted">运营成本</p>
                        <p className="text-sm font-medium text-foreground">
                          {formatCurrency(financialData.costs.operation)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-foreground-muted">维护成本</p>
                        <p className="text-sm font-medium text-foreground">
                          {formatCurrency(financialData.costs.maintenance)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 利润分析 */}
            {financialData && (
              <div className="mb-8">
                <h3 className="text-md font-medium text-foreground-muted mb-4">利润分析</h3>
                <div className="card-electric">
                  <div className="card-content-standard">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-foreground-muted">毛利润</p>
                        <p className="text-2xl font-bold text-foreground">
                          {formatCurrency(financialData.profit.gross)}
                        </p>
                        <p className="text-sm text-foreground-muted mt-1">
                          利润率: {financialData.profit.margin}%
                        </p>
                      </div>
                      <TrendingUp className="w-8 h-8 text-foreground-muted" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 结算报告 */}
          <div className="page-section">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">结算报告</h2>
              <button className="btn-electric button-sm">
                <Download className="w-4 h-4 mr-2" />
                导出报告
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 报告列表 */}
              <div>
                <h3 className="text-md font-medium text-foreground-muted mb-4">报告列表</h3>
                <div className="space-y-3">
                  {reports.map((report) => (
                    <div key={report.id} className="card-electric interactive-hover cursor-pointer" onClick={() => setSelectedReport(report)}>
                      <div className="card-content-standard">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-foreground">{report.period}</h4>
                            <p className="text-sm text-foreground-muted">
                              收入: {formatCurrency(report.revenue)}
                            </p>
                            <p className="text-xs text-foreground-muted">
                              生成时间: {new Date(report.generatedAt).toLocaleDateString('zh-CN')}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getStatusBadge(report.status)}
                            <button className="btn-outline button-sm">
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 报告详情预览 */}
              <div>
                <h3 className="text-md font-medium text-foreground-muted mb-4">报告详情</h3>
                <div className="card-electric h-96">
                  <div className="card-content-standard h-full">
                    {selectedReport ? (
                      <div className="space-y-4">
                        <div className="border-b border-border pb-4">
                          <h4 className="text-lg font-medium text-foreground">{selectedReport.period} 结算报告</h4>
                          <p className="text-sm text-foreground-muted mt-1">
                            生成时间: {new Date(selectedReport.generatedAt).toLocaleDateString('zh-CN')}
                          </p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <p className="text-sm text-foreground-muted">总收入</p>
                            <p className="text-xl font-bold text-foreground">
                              {formatCurrency(selectedReport.revenue)}
                            </p>
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm text-foreground-muted">状态</p>
                            <div>{getStatusBadge(selectedReport.status)}</div>
                          </div>
                        </div>
                        
                        <div className="pt-4">
                          <button className="btn-outline w-full">
                            <Download className="w-4 h-4 mr-2" />
                            下载完整报告
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center h-full flex items-center justify-center">
                        <div>
                          <FileText className="w-16 h-16 text-foreground-muted mx-auto mb-4" />
                          <h4 className="text-lg font-medium text-foreground mb-2">请选择一个报告查看详情</h4>
                          <p className="text-foreground-muted">点击左侧报告列表中的任意报告查看详细内容</p>
                        </div>
                      </div>
                    )}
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
