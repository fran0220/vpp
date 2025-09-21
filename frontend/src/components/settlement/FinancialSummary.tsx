'use client'

import { useState, useEffect } from 'react'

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
    target: number
    achievement: number
  }
  kpis: {
    roi: number
    ebitda: number
    cashFlow: number
    debtRatio: number
  }
}

const FinancialSummary = () => {
  const [financialData, setFinancialData] = useState<FinancialData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState('current_month')

  const periods = [
    { value: 'current_month', label: '本月' },
    { value: 'last_month', label: '上月' },
    { value: 'current_year', label: '本年' },
    { value: 'last_year', label: '去年' }
  ]

  const fetchFinancialData = async (period: string) => {
    setLoading(true)
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl(`/api/settlement/financial-summary?period=${period}`))
      if (response.ok) {
        const data = await response.json()
        setFinancialData(data)
      }
    } catch (_error) {
      console.error('Failed to fetch financial data:', _error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFinancialData(selectedPeriod)
  }, [selectedPeriod])

  const formatCurrency = (amount: number) => {
    return `¥${amount.toLocaleString()}`
  }

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`
  }

  if (loading) {
    return (
      <div className="card-electric fade-in-up">
        <h2 className="text-lg font-semibold text-electric-blue mb-4">财务汇总</h2>
        <div className="animate-pulse space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 bg-electric-dark/20 rounded"></div>
          ))}
        </div>
      </div>
    )
  }

  if (!financialData) {
    return (
      <div className="card-electric fade-in-up">
        <h2 className="text-lg font-semibold text-electric-blue mb-4">财务汇总</h2>
        <div className="text-center py-8">
          <div className="text-electric-red text-lg mb-2">⚠️</div>
          <p className="text-electric-gray">财务数据加载失败</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card-electric fade-in-up">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-electric-blue">财务汇总</h2>
        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="px-3 py-1 border border-electric-blue/30 rounded-md text-sm bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
        >
          {periods.map((period) => (
            <option key={period.value} value={period.value}>
              {period.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-6">
        {/* 期间信息 */}
        <div className="text-center">
          <h3 className="text-xl font-bold text-electric-blue">{financialData.period}</h3>
        </div>

        {/* 收入概览 */}
        <div>
          <h4 className="text-md font-medium text-electric-blue mb-3">收入概览</h4>
          <div className="space-y-3">
            <div className="bg-electric-green/10 border border-electric-green/30 rounded-lg p-4 interactive-hover">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-electric-green">总收入</div>
                  <div className="text-xl font-bold text-electric-green">
                    {formatCurrency(financialData.revenue.total)}
                  </div>
                </div>
                <div className="text-electric-green text-2xl">💰</div>
              </div>
              <div className="mt-2 flex items-center">
                <span className={`text-sm ${
                  financialData.revenue.growth >= 0 ? 'text-electric-green' : 'text-electric-red'
                }`}>
                  {financialData.revenue.growth >= 0 ? '↗️' : '↘️'}
                  {formatPercentage(Math.abs(financialData.revenue.growth))}
                </span>
                <span className="text-xs text-electric-gray ml-2">同比增长</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-electric-blue/10 border border-electric-blue/30 rounded-lg p-3 interactive-hover">
                <div className="text-xs font-medium text-electric-blue">电能收入</div>
                <div className="text-lg font-bold text-electric-blue">
                  {formatCurrency(financialData.revenue.energy)}
                </div>
              </div>
              <div className="bg-electric-purple/10 border border-electric-purple/30 rounded-lg p-3 interactive-hover">
                <div className="text-xs font-medium text-electric-purple">辅助服务</div>
                <div className="text-lg font-bold text-electric-purple">
                  {formatCurrency(financialData.revenue.ancillary)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 成本分析 */}
        <div>
          <h4 className="text-md font-medium text-electric-blue mb-3">成本分析</h4>
          <div className="space-y-3">
            <div className="bg-electric-red/10 border border-electric-red/30 rounded-lg p-4 interactive-hover">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-electric-red">总成本</div>
                  <div className="text-xl font-bold text-electric-red">
                    {formatCurrency(financialData.costs.total)}
                  </div>
                </div>
                <div className="text-electric-red text-2xl">📊</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-electric-gray">燃料成本</span>
                <span className="text-sm font-medium text-electric-blue">
                  {formatCurrency(financialData.costs.fuel)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-electric-gray">运营成本</span>
                <span className="text-sm font-medium text-electric-blue">
                  {formatCurrency(financialData.costs.operation)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-electric-gray">维护成本</span>
                <span className="text-sm font-medium text-electric-blue">
                  {formatCurrency(financialData.costs.maintenance)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 利润分析 */}
        <div>
          <h4 className="text-md font-medium text-electric-blue mb-3">利润分析</h4>
          <div className="space-y-3">
            <div className="bg-electric-yellow/10 border border-electric-yellow/30 rounded-lg p-4 interactive-hover">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-electric-yellow">毛利润</div>
                  <div className="text-xl font-bold text-electric-yellow">
                    {formatCurrency(financialData.profit.gross)}
                  </div>
                </div>
                <div className="text-electric-yellow text-2xl">📈</div>
              </div>
              <div className="mt-2">
                <div className="flex justify-between text-sm">
                  <span className="text-electric-gray">利润率</span>
                  <span className="font-medium text-electric-blue">{formatPercentage(financialData.profit.margin)}</span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-electric-gray">目标完成率</span>
                  <span className={`font-medium ${
                    financialData.profit.achievement >= 100 ? 'text-electric-green' : 'text-electric-red'
                  }`}>
                    {formatPercentage(financialData.profit.achievement)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 关键指标 */}
        <div>
          <h4 className="text-md font-medium text-electric-blue mb-3">关键指标</h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-electric-dark/10 border border-electric-blue/30 rounded-lg p-3 interactive-hover">
              <div className="text-xs font-medium text-electric-gray">ROI</div>
              <div className="text-lg font-bold text-electric-blue">
                {formatPercentage(financialData.kpis.roi)}
              </div>
            </div>
            <div className="bg-electric-dark/10 border border-electric-blue/30 rounded-lg p-3 interactive-hover">
              <div className="text-xs font-medium text-electric-gray">EBITDA</div>
              <div className="text-lg font-bold text-electric-blue">
                {formatCurrency(financialData.kpis.ebitda)}
              </div>
            </div>
            <div className="bg-electric-dark/10 border border-electric-blue/30 rounded-lg p-3 interactive-hover">
              <div className="text-xs font-medium text-electric-gray">现金流</div>
              <div className="text-lg font-bold text-electric-blue">
                {formatCurrency(financialData.kpis.cashFlow)}
              </div>
            </div>
            <div className="bg-electric-dark/10 border border-electric-blue/30 rounded-lg p-3 interactive-hover">
              <div className="text-xs font-medium text-electric-gray">负债率</div>
              <div className="text-lg font-bold text-electric-blue">
                {formatPercentage(financialData.kpis.debtRatio * 100)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FinancialSummary
