/**
 * 风险评估算法库
 * 提供各种风险指标计算和预警机制
 */

export interface RiskMetrics {
  // 价格风险
  priceVolatility: number // 价格波动率
  priceDeviation: number // 价格偏离度
  
  // 市场风险
  marketLiquidity: number // 市场流动性
  concentrationRisk: number // 集中度风险
  
  // 操作风险
  systemReliability: number // 系统可靠性
  dataQuality: number // 数据质量
  
  // 信用风险
  counterpartyRisk: number // 交易对手风险
  settlementRisk: number // 结算风险
  
  // 综合风险
  overallRisk: number // 综合风险评分
  riskLevel: 'low' | 'medium' | 'high' | 'critical' // 风险等级
}

export interface RiskAlert {
  id: string
  type: 'price' | 'market' | 'operational' | 'credit' | 'system'
  level: 'info' | 'warning' | 'critical'
  message: string
  metric: string
  value: number
  threshold: number
  timestamp: string
  acknowledged: boolean
}

export interface RiskThresholds {
  priceVolatility: { warning: number; critical: number }
  priceDeviation: { warning: number; critical: number }
  marketLiquidity: { warning: number; critical: number }
  concentrationRisk: { warning: number; critical: number }
  systemReliability: { warning: number; critical: number }
  dataQuality: { warning: number; critical: number }
  counterpartyRisk: { warning: number; critical: number }
  settlementRisk: { warning: number; critical: number }
}

// 默认风险阈值
export const DEFAULT_RISK_THRESHOLDS: RiskThresholds = {
  priceVolatility: { warning: 0.15, critical: 0.25 },
  priceDeviation: { warning: 0.10, critical: 0.20 },
  marketLiquidity: { warning: 0.30, critical: 0.50 },
  concentrationRisk: { warning: 0.60, critical: 0.80 },
  systemReliability: { warning: 0.95, critical: 0.90 },
  dataQuality: { warning: 0.90, critical: 0.80 },
  counterpartyRisk: { warning: 0.20, critical: 0.40 },
  settlementRisk: { warning: 0.15, critical: 0.30 }
}

/**
 * 计算价格波动率
 */
export function calculatePriceVolatility(prices: number[], period: number = 20): number {
  if (prices.length < period) return 0
  
  const recentPrices = prices.slice(-period)
  const returns = []
  
  for (let i = 1; i < recentPrices.length; i++) {
    const returnRate = (recentPrices[i] - recentPrices[i - 1]) / recentPrices[i - 1]
    returns.push(returnRate)
  }
  
  const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length
  
  return Math.sqrt(variance)
}

/**
 * 计算价格偏离度
 */
export function calculatePriceDeviation(currentPrice: number, benchmarkPrice: number): number {
  return Math.abs(currentPrice - benchmarkPrice) / benchmarkPrice
}

/**
 * 计算市场流动性指标
 */
export function calculateMarketLiquidity(volume: number, avgVolume: number, spread: number): number {
  const volumeRatio = volume / avgVolume
  const liquidityScore = volumeRatio / (1 + spread)
  return Math.min(liquidityScore, 1)
}

/**
 * 计算集中度风险
 */
export function calculateConcentrationRisk(positions: number[]): number {
  const total = positions.reduce((sum, pos) => sum + pos, 0)
  if (total === 0) return 0
  
  const shares = positions.map(pos => pos / total)
  const herfindahlIndex = shares.reduce((sum, share) => sum + Math.pow(share, 2), 0)
  
  return herfindahlIndex
}

/**
 * 计算系统可靠性
 */
export function calculateSystemReliability(uptime: number, totalTime: number): number {
  return uptime / totalTime
}

/**
 * 计算数据质量指标
 */
export function calculateDataQuality(validRecords: number, totalRecords: number): number {
  return validRecords / totalRecords
}

/**
 * 计算交易对手风险
 */
export function calculateCounterpartyRisk(creditRating: number, exposureAmount: number, maxExposure: number): number {
  const exposureRatio = exposureAmount / maxExposure
  const riskScore = (1 - creditRating) * exposureRatio
  return Math.min(riskScore, 1)
}

/**
 * 计算结算风险
 */
export function calculateSettlementRisk(pendingAmount: number, totalAmount: number, settlementDelay: number): number {
  const exposureRatio = pendingAmount / totalAmount
  const delayFactor = Math.min(settlementDelay / 7, 1) // 7天为基准
  return exposureRatio * delayFactor
}

/**
 * 综合风险评估
 */
export function assessOverallRisk(metrics: Partial<RiskMetrics>): { score: number; level: RiskMetrics['riskLevel'] } {
  const weights = {
    priceVolatility: 0.20,
    priceDeviation: 0.15,
    marketLiquidity: 0.15,
    concentrationRisk: 0.15,
    systemReliability: 0.10,
    dataQuality: 0.10,
    counterpartyRisk: 0.10,
    settlementRisk: 0.05
  }
  
  let weightedSum = 0
  let totalWeight = 0
  
  Object.entries(weights).forEach(([key, weight]) => {
    const value = metrics[key as keyof RiskMetrics] as number
    if (value !== undefined) {
      // 对于可靠性和质量指标，风险与数值成反比
      const riskValue = ['systemReliability', 'dataQuality'].includes(key) 
        ? 1 - value 
        : value
      
      weightedSum += riskValue * weight
      totalWeight += weight
    }
  })
  
  const score = totalWeight > 0 ? weightedSum / totalWeight : 0
  
  let level: RiskMetrics['riskLevel']
  if (score < 0.3) level = 'low'
  else if (score < 0.6) level = 'medium'
  else if (score < 0.8) level = 'high'
  else level = 'critical'
  
  return { score, level }
}

/**
 * 生成风险告警
 */
export function generateRiskAlerts(
  metrics: RiskMetrics, 
  thresholds: RiskThresholds = DEFAULT_RISK_THRESHOLDS
): RiskAlert[] {
  const alerts: RiskAlert[] = []
  
  const checkMetric = (
    metricName: keyof RiskThresholds,
    value: number,
    type: RiskAlert['type'],
    displayName: string,
    inverse: boolean = false
  ) => {
    const threshold = thresholds[metricName]
    const criticalCondition = inverse ? value < threshold.critical : value > threshold.critical
    const warningCondition = inverse ? value < threshold.warning : value > threshold.warning
    
    if (criticalCondition) {
      alerts.push({
        id: `${metricName}_${Date.now()}`,
        type,
        level: 'critical',
        message: `${displayName}达到严重风险水平`,
        metric: metricName,
        value,
        threshold: threshold.critical,
        timestamp: new Date().toISOString(),
        acknowledged: false
      })
    } else if (warningCondition) {
      alerts.push({
        id: `${metricName}_${Date.now()}`,
        type,
        level: 'warning',
        message: `${displayName}超过警告阈值`,
        metric: metricName,
        value,
        threshold: threshold.warning,
        timestamp: new Date().toISOString(),
        acknowledged: false
      })
    }
  }
  
  checkMetric('priceVolatility', metrics.priceVolatility, 'price', '价格波动率')
  checkMetric('priceDeviation', metrics.priceDeviation, 'price', '价格偏离度')
  checkMetric('marketLiquidity', metrics.marketLiquidity, 'market', '市场流动性', true)
  checkMetric('concentrationRisk', metrics.concentrationRisk, 'market', '集中度风险')
  checkMetric('systemReliability', metrics.systemReliability, 'operational', '系统可靠性', true)
  checkMetric('dataQuality', metrics.dataQuality, 'operational', '数据质量', true)
  checkMetric('counterpartyRisk', metrics.counterpartyRisk, 'credit', '交易对手风险')
  checkMetric('settlementRisk', metrics.settlementRisk, 'credit', '结算风险')
  
  return alerts
}

/**
 * 风险趋势分析
 */
export function analyzeRiskTrend(historicalMetrics: RiskMetrics[], period: number = 7): {
  trend: 'improving' | 'stable' | 'deteriorating'
  changeRate: number
} {
  if (historicalMetrics.length < 2) {
    return { trend: 'stable', changeRate: 0 }
  }

  const recentMetrics = historicalMetrics.slice(-period)
  const scores = recentMetrics.map(m => m.overallRisk)

  // 计算线性回归斜率
  const n = scores.length
  const sumX = (n * (n - 1)) / 2
  const sumY = scores.reduce((sum, score) => sum + score, 0)
  const sumXY = scores.reduce((sum, score, index) => sum + index * score, 0)
  const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX)

  let trend: 'improving' | 'stable' | 'deteriorating'
  if (slope < -0.01) trend = 'improving'
  else if (slope > 0.01) trend = 'deteriorating'
  else trend = 'stable'

  return { trend, changeRate: Math.abs(slope) }
}

/**
 * 生成风险报告
 */
export function generateRiskReport(metrics: RiskMetrics, alerts: RiskAlert[]): {
  summary: string
  recommendations: string[]
  priority: 'low' | 'medium' | 'high'
} {
  const { level, score } = { level: metrics.riskLevel, score: metrics.overallRisk }
  const criticalAlerts = alerts.filter(a => a.level === 'critical')
  const warningAlerts = alerts.filter(a => a.level === 'warning')

  let summary = ''
  let recommendations: string[] = []
  let priority: 'low' | 'medium' | 'high' = 'low'

  switch (level) {
    case 'low':
      summary = `当前风险水平较低（${(score * 100).toFixed(1)}%），系统运行状态良好。`
      recommendations = ['继续监控关键指标', '定期更新风险评估模型']
      priority = 'low'
      break

    case 'medium':
      summary = `当前风险水平中等（${(score * 100).toFixed(1)}%），需要关注部分风险指标。`
      recommendations = ['加强风险监控频率', '检查异常指标原因', '准备应急预案']
      priority = 'medium'
      break

    case 'high':
      summary = `当前风险水平较高（${(score * 100).toFixed(1)}%），建议立即采取风险控制措施。`
      recommendations = ['立即检查高风险指标', '启动风险控制流程', '通知相关负责人', '考虑降低交易规模']
      priority = 'high'
      break

    case 'critical':
      summary = `当前风险水平严重（${(score * 100).toFixed(1)}%），必须立即采取紧急措施！`
      recommendations = ['立即停止高风险交易', '启动紧急应急预案', '通知高级管理层', '进行全面风险排查']
      priority = 'high'
      break
  }

  // 根据具体告警添加针对性建议
  if (criticalAlerts.length > 0) {
    recommendations.unshift(`处理 ${criticalAlerts.length} 个严重风险告警`)
  }

  if (warningAlerts.length > 0) {
    recommendations.push(`关注 ${warningAlerts.length} 个风险警告`)
  }

  return { summary, recommendations, priority }
}
