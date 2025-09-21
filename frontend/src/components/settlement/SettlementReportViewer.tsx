'use client'

import { useState, useEffect } from 'react'

interface SettlementReport {
  reportId: string
  period: string
  periodType: string
  status: 'completed' | 'pending' | 'draft'
  totalRevenue: number
  deviationPenalty: number
  ancillaryServiceFee: number
  netIncome: number
  riskMetrics: {
    var95: number
    maxDrawdown: number
    sharpeRatio: number
    volatility: number
  }
  performanceAnalysis: {
    successRate: number
    avgProfitMargin: number
    bestStrategy: string
    worstStrategy: string
    totalTrades: number
    profitableTrades: number
  }
  details: Array<{
    date: string
    unitId: string
    quantity: number
    price: number
    revenue: number
    status: string
  }>
  summary: {
    profitMargin: number
    riskAdjustedReturn: number
    complianceScore: number
    recommendations: string[]
  }
  generatedAt: string
}

const SettlementReportViewer = () => {
  const [reports, setReports] = useState<SettlementReport[]>([])
  const [selectedReport, setSelectedReport] = useState<SettlementReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [reportLoading, setReportLoading] = useState(false)

  const fetchReports = async () => {
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl('/api/settlement/reports'))
      if (response.ok) {
        const data = await response.json()
        setReports(data.data)
      }
    } catch (_error) {
      console.error('Failed to fetch settlement report:', _error)
    } finally {
      setLoading(false)
    }
  }

  const fetchReportDetail = async (reportId: string) => {
    setReportLoading(true)
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl(`/api/settlement/reports/${reportId}`))
      if (response.ok) {
        const data = await response.json()
        setSelectedReport(data)
      }
    } catch (_error) {
      console.error('Failed to fetch report detail:', _error)
    } finally {
      setReportLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
  }, [])

  const handleExport = (format: string) => {
    if (!selectedReport) return
    
    // 模拟导出功能
    const filename = `settlement_report_${selectedReport.reportId}.${format}`
    alert(`正在导出 ${filename}...`)
  }

  return (
    <div className="card-electric fade-in-up">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-electric-blue">结算报告</h2>
        {selectedReport && (
          <div className="flex space-x-2">
            <button
              onClick={() => handleExport('pdf')}
              className="btn-electric btn-electric-red text-sm"
            >
              📄 PDF
            </button>
            <button
              onClick={() => handleExport('excel')}
              className="btn-electric btn-electric-green text-sm"
            >
              📊 Excel
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 报告列表 */}
        <div className="md:col-span-1">
          <h3 className="text-md font-medium text-electric-blue mb-3">报告列表</h3>
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-electric-dark/20 rounded animate-pulse"></div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {reports.map((report) => (
                <div
                  key={report.reportId}
                  onClick={() => fetchReportDetail(report.reportId)}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors interactive-hover ${
                    selectedReport?.reportId === report.reportId
                      ? 'border-electric-cyan bg-electric-cyan/10'
                      : 'border-electric-blue/30 hover:border-electric-blue hover:bg-electric-dark/10'
                  }`}
                >
                  <div className="font-medium text-sm text-electric-blue">{report.period}</div>
                  <div className="text-xs text-electric-gray mt-1">
                    收入: ¥{report.totalRevenue.toLocaleString()}
                  </div>
                  <div className="text-xs text-electric-gray">
                    状态: <span className={`${
                      report.status === 'completed' ? 'text-electric-green' :
                      report.status === 'pending' ? 'text-electric-yellow' : 'text-electric-gray'
                    }`}>
                      {report.status === 'completed' ? '已完成' :
                       report.status === 'pending' ? '处理中' : '草稿'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 报告详情 */}
        <div className="md:col-span-2">
          {reportLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-6 bg-electric-dark/20 rounded w-1/3"></div>
              <div className="h-4 bg-electric-dark/20 rounded w-full"></div>
              <div className="h-4 bg-electric-dark/20 rounded w-2/3"></div>
              <div className="h-32 bg-electric-dark/20 rounded"></div>
            </div>
          ) : selectedReport ? (
            <div className="space-y-6">
              {/* 报告头部 */}
              <div>
                <h3 className="text-lg font-medium text-electric-blue">{selectedReport.period} 结算报告</h3>
                <p className="text-sm text-electric-gray">
                  生成时间: {new Date(selectedReport.generatedAt).toLocaleString('zh-CN')}
                </p>
              </div>

              {/* 财务概览 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-electric-green/10 border border-electric-green/30 rounded-lg p-4 interactive-hover">
                  <div className="text-sm font-medium text-electric-green">总收入</div>
                  <div className="text-2xl font-bold text-electric-green">
                    ¥{selectedReport.totalRevenue.toLocaleString()}
                  </div>
                </div>
                <div className="bg-electric-blue/10 border border-electric-blue/30 rounded-lg p-4 interactive-hover">
                  <div className="text-sm font-medium text-electric-blue">净收入</div>
                  <div className="text-2xl font-bold text-electric-blue">
                    ¥{selectedReport.netIncome.toLocaleString()}
                  </div>
                </div>
                <div className="bg-electric-red/10 border border-electric-red/30 rounded-lg p-4 interactive-hover">
                  <div className="text-sm font-medium text-electric-red">偏差惩罚</div>
                  <div className="text-xl font-bold text-electric-red">
                    ¥{Math.abs(selectedReport.deviationPenalty).toLocaleString()}
                  </div>
                </div>
                <div className="bg-electric-purple/10 border border-electric-purple/30 rounded-lg p-4 interactive-hover">
                  <div className="text-sm font-medium text-electric-purple">辅助服务费</div>
                  <div className="text-xl font-bold text-electric-purple">
                    ¥{selectedReport.ancillaryServiceFee.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* 绩效指标 */}
              <div>
                <h4 className="text-md font-medium text-electric-blue mb-3">绩效分析</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-electric-gray">成功率</span>
                      <span className="text-sm font-medium text-electric-blue">
                        {(selectedReport.performanceAnalysis.successRate * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-electric-gray">利润率</span>
                      <span className="text-sm font-medium text-electric-blue">
                        {selectedReport.summary.profitMargin.toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-electric-gray">总交易次数</span>
                      <span className="text-sm font-medium text-electric-blue">
                        {selectedReport.performanceAnalysis.totalTrades}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-electric-gray">风险调整收益</span>
                      <span className="text-sm font-medium text-electric-blue">
                        {selectedReport.summary.riskAdjustedReturn.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-electric-gray">合规分数</span>
                      <span className="text-sm font-medium text-electric-blue">
                        {(selectedReport.summary.complianceScore * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-electric-gray">盈利交易</span>
                      <span className="text-sm font-medium text-electric-blue">
                        {selectedReport.performanceAnalysis.profitableTrades}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 风险指标 */}
              <div>
                <h4 className="text-md font-medium text-electric-blue mb-3">风险指标</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex justify-between">
                    <span className="text-sm text-electric-gray">VaR (95%)</span>
                    <span className="text-sm font-medium text-electric-blue">
                      ¥{selectedReport.riskMetrics.var95.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-electric-gray">最大回撤</span>
                    <span className="text-sm font-medium text-electric-blue">
                      ¥{selectedReport.riskMetrics.maxDrawdown.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-electric-gray">夏普比率</span>
                    <span className="text-sm font-medium text-electric-blue">
                      {selectedReport.riskMetrics.sharpeRatio.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-electric-gray">波动率</span>
                    <span className="text-sm font-medium text-electric-blue">
                      {(selectedReport.riskMetrics.volatility * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* 建议 */}
              <div>
                <h4 className="text-md font-medium text-electric-blue mb-3">优化建议</h4>
                <div className="space-y-2">
                  {selectedReport.summary.recommendations.map((recommendation, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <span className="text-electric-cyan mt-1">•</span>
                      <span className="text-sm text-electric-gray">{recommendation}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-electric-gray text-4xl mb-4">📋</div>
              <p className="text-electric-gray">请选择一个报告查看详情</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SettlementReportViewer
