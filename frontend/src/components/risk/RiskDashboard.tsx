'use client'

import { useState, useEffect } from 'react'
import { 
  RiskMetrics, 
  RiskAlert, 
  assessOverallRisk, 
  generateRiskAlerts, 
  generateRiskReport,
  analyzeRiskTrend,
  calculatePriceVolatility,
  calculateMarketLiquidity,
  calculateConcentrationRisk
} from '@/lib/riskAssessment'
import { MultiDimensionalChart, RealtimeChart } from '@/components/charts'

const RiskDashboard = () => {
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null)
  const [riskAlerts, setRiskAlerts] = useState<RiskAlert[]>([])
  const [historicalData, setHistoricalData] = useState<Array<{
    timestamp: string;
    value: number;
    riskLevel: 'low' | 'medium' | 'high';
    category: string;
  }>>([])
  const [loading, setLoading] = useState(true)

  // 模拟风险数据生成
  useEffect(() => {
    const generateMockRiskData = () => {
      // 模拟市场价格数据
      const prices = Array.from({ length: 30 }, (_, i) => 
        800 + Math.sin(i * 0.2) * 100 + Math.random() * 50
      )
      
      const metrics: RiskMetrics = {
        priceVolatility: calculatePriceVolatility(prices),
        priceDeviation: 0.08 + Math.random() * 0.1,
        marketLiquidity: calculateMarketLiquidity(1200, 1000, 0.02),
        concentrationRisk: calculateConcentrationRisk([300, 200, 150, 100, 50]),
        systemReliability: 0.95 + Math.random() * 0.04,
        dataQuality: 0.92 + Math.random() * 0.06,
        counterpartyRisk: 0.05 + Math.random() * 0.15,
        settlementRisk: 0.03 + Math.random() * 0.1,
        overallRisk: 0,
        riskLevel: 'low'
      }

      const { score, level } = assessOverallRisk(metrics)
      metrics.overallRisk = score
      metrics.riskLevel = level

      return metrics
    }

    const generateHistoricalData = () => {
      const data = []
      const now = new Date()
      for (let i = 29; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
        const mockMetrics = generateMockRiskData()
        data.push({
          timestamp: time.toISOString(),
          value: mockMetrics.overallRisk * 100,
          riskLevel: mockMetrics.riskLevel as 'low' | 'medium' | 'high',
          category: '风险监控'
        })
      }
      return data
    }

    const metrics = generateMockRiskData()
    const alerts = generateRiskAlerts(metrics)
    const historical = generateHistoricalData()

    setRiskMetrics(metrics)
    setRiskAlerts(alerts)
    setHistoricalData(historical)
    setLoading(false)
  }, [])

  if (loading || !riskMetrics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 bg-electric-blue rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-background text-2xl">📊</span>
          </div>
          <p className="text-foreground-secondary">正在加载风险数据...</p>
        </div>
      </div>
    )
  }

  const riskReport = generateRiskReport(riskMetrics, riskAlerts)
  const _riskTrend = analyzeRiskTrend([riskMetrics])

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-status-success bg-status-success/20'
      case 'medium': return 'text-status-warning bg-status-warning/20'
      case 'high': return 'text-electric-orange bg-electric-orange/20'
      case 'critical': return 'text-status-error bg-status-error/20'
      default: return 'text-foreground-muted bg-background-tertiary'
    }
  }

  const getRiskLevelText = (level: string) => {
    switch (level) {
      case 'low': return '低风险'
      case 'medium': return '中等风险'
      case 'high': return '高风险'
      case 'critical': return '严重风险'
      default: return '未知'
    }
  }

  const getAlertIcon = (level: string) => {
    switch (level) {
      case 'critical': return '🚨'
      case 'warning': return '⚠️'
      case 'info': return 'ℹ️'
      default: return '📢'
    }
  }

  const multiDimData = [
    {
      name: '当前风险状况',
      dimensions: {
        '价格风险': riskMetrics.priceVolatility * 100,
        '市场风险': (1 - riskMetrics.marketLiquidity) * 100,
        '操作风险': (1 - riskMetrics.systemReliability) * 100,
        '信用风险': riskMetrics.counterpartyRisk * 100,
        '数据质量': (1 - riskMetrics.dataQuality) * 100
      },
      category: '风险评估'
    }
  ]

  return (
    <div className="space-y-6">
      {/* 风险概览 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card-electric rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground">
                {(riskMetrics.overallRisk * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-foreground-muted">综合风险评分</div>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskLevelColor(riskMetrics.riskLevel)}`}>
              {getRiskLevelText(riskMetrics.riskLevel)}
            </div>
          </div>
        </div>

        <div className="card-electric rounded-lg p-6">
          <div className="text-2xl font-bold text-status-error">
            {riskAlerts.filter(a => a.level === 'critical').length}
          </div>
          <div className="text-sm text-foreground-muted">严重告警</div>
        </div>

        <div className="card-electric rounded-lg p-6">
          <div className="text-2xl font-bold text-status-warning">
            {riskAlerts.filter(a => a.level === 'warning').length}
          </div>
          <div className="text-sm text-foreground-muted">风险警告</div>
        </div>

        <div className="card-electric rounded-lg p-6">
          <div className="text-2xl font-bold text-electric-blue">
            {(riskMetrics.priceVolatility * 100).toFixed(1)}%
          </div>
          <div className="text-sm text-foreground-muted">价格波动率</div>
        </div>
      </div>

      {/* 风险趋势和雷达图 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RealtimeChart
          data={historicalData}
          title="风险趋势监控"
          height="350px"
          showThresholds={true}
          warningThreshold={60}
          criticalThreshold={80}
        />

        <MultiDimensionalChart
          data={multiDimData}
          title="风险维度分析"
          chartType="radar"
          height="350px"
          dimensions={['价格风险', '市场风险', '操作风险', '信用风险', '数据质量']}
        />
      </div>

      {/* 详细指标 */}
      <div className="card-electric rounded-lg p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">详细风险指标</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <div className="text-sm font-medium text-foreground">价格波动率</div>
            <div className="text-2xl font-bold text-foreground">
              {(riskMetrics.priceVolatility * 100).toFixed(2)}%
            </div>
            <div className="w-full bg-background-tertiary rounded-full h-2">
              <div 
                className="bg-electric-blue h-2 rounded-full" 
                style={{ width: `${Math.min(riskMetrics.priceVolatility * 400, 100)}%` }}
              ></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium text-foreground">市场流动性</div>
            <div className="text-2xl font-bold text-foreground">
              {(riskMetrics.marketLiquidity * 100).toFixed(1)}%
            </div>
            <div className="w-full bg-background-tertiary rounded-full h-2">
              <div 
                className="bg-status-success h-2 rounded-full" 
                style={{ width: `${riskMetrics.marketLiquidity * 100}%` }}
              ></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium text-foreground">系统可靠性</div>
            <div className="text-2xl font-bold text-foreground">
              {(riskMetrics.systemReliability * 100).toFixed(1)}%
            </div>
            <div className="w-full bg-background-tertiary rounded-full h-2">
              <div 
                className="bg-status-success h-2 rounded-full" 
                style={{ width: `${riskMetrics.systemReliability * 100}%` }}
              ></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium text-foreground">交易对手风险</div>
            <div className="text-2xl font-bold text-foreground">
              {(riskMetrics.counterpartyRisk * 100).toFixed(1)}%
            </div>
            <div className="w-full bg-background-tertiary rounded-full h-2">
              <div 
                className="bg-status-error h-2 rounded-full" 
                style={{ width: `${riskMetrics.counterpartyRisk * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* 风险告警 */}
      {riskAlerts.length > 0 && (
        <div className="card-electric rounded-lg p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">风险告警</h3>
          <div className="space-y-3">
            {riskAlerts.slice(0, 5).map((alert) => (
              <div key={alert.id} className="flex items-start space-x-3 p-3 bg-background-tertiary rounded-md">
                <span className="text-lg">{getAlertIcon(alert.level)}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-foreground">{alert.message}</div>
                    <div className="text-xs text-foreground-muted">
                      {new Date(alert.timestamp).toLocaleTimeString('zh-CN')}
                    </div>
                  </div>
                  <div className="text-sm text-foreground-secondary mt-1">
                    {alert.metric}: {alert.value.toFixed(3)} (阈值: {alert.threshold.toFixed(3)})
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 风险报告 */}
      <div className="card-electric rounded-lg p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">风险评估报告</h3>
        <div className="space-y-4">
          <div>
            <div className="text-sm font-medium text-foreground mb-2">风险概述</div>
            <p className="text-foreground-secondary">{riskReport.summary}</p>
          </div>
          
          <div>
            <div className="text-sm font-medium text-foreground mb-2">建议措施</div>
            <ul className="space-y-1">
              {riskReport.recommendations.map((rec, index) => (
                <li key={index} className="text-foreground-secondary flex items-start">
                  <span className="text-electric-blue mr-2">•</span>
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RiskDashboard
