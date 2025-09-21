'use client'

import { useState, useEffect } from 'react'

interface OptimizationData {
  optimizationId: string
  strategy: string
  suggestedBids: Array<{
    quantity: number
    price: number
    probability: number
  }>
  estimatedRevenue: number
  riskAssessment: {
    level: string
    factors: string[]
  }
  alternativeStrategies: Array<{
    name: string
    estimatedRevenue: number
  }>
  computeTime: number
  timestamp: string
}

const OptimizationResult = () => {
  const [optimizationData, setOptimizationData] = useState<OptimizationData | null>(null)
  const [loading, setLoading] = useState(false)

  // 模拟获取最新优化结果
  const fetchLatestOptimization = async () => {
    setLoading(true)
    try {
      // 这里应该从状态管理或API获取最新的优化结果
      // 暂时使用模拟数据
      const mockData: OptimizationData = {
        optimizationId: 'opt-12345678',
        strategy: 'balanced',
        suggestedBids: [
          { quantity: 100, price: 480.50, probability: 0.85 },
          { quantity: 150, price: 520.30, probability: 0.72 },
          { quantity: 200, price: 565.80, probability: 0.58 }
        ],
        estimatedRevenue: 185420.50,
        riskAssessment: {
          level: 'medium',
          factors: ['price_volatility']
        },
        alternativeStrategies: [
          { name: 'conservative', estimatedRevenue: 168350.20 },
          { name: 'aggressive', estimatedRevenue: 203890.80 }
        ],
        computeTime: 1.25,
        timestamp: new Date().toISOString()
      }
      
      setOptimizationData(mockData)
    } catch (_error) {
      console.error('Failed to fetch optimization data:', _error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLatestOptimization()
  }, [])

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-electric-green bg-electric-green/10 border-electric-green/20'
      case 'medium': return 'text-electric-orange bg-electric-orange/10 border-electric-orange/20'
      case 'high': return 'text-electric-red bg-electric-red/10 border-electric-red/20'
      default: return 'text-foreground-muted bg-background-tertiary border-border'
    }
  }

  const getStrategyLabel = (strategy: string) => {
    switch (strategy) {
      case 'conservative': return '保守策略'
      case 'balanced': return '平衡策略'
      case 'aggressive': return '激进策略'
      default: return strategy
    }
  }

  const handleSubmitBid = async () => {
    if (!optimizationData) return
    
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl('/api/trading/submit'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          unitId: 'UNIT-001',
          bids: optimizationData.suggestedBids.map(bid => ({
            quantity: bid.quantity,
            price: bid.price
          })),
          strategy: optimizationData.strategy,
          validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        })
      })
      
      if (response.ok) {
        const result = await response.json()
        alert(`报价提交成功！提交ID: ${result.submissionId}`)
      }
    } catch (_error) {
      console.error('Failed to submit bid:', _error)
      alert('提交报价失败，请重试')
    }
  }

  if (loading) {
    return (
      <div className="card-electric interactive-hover">
        <div className="card-content-standard">
          <h2 className="text-heading-2 text-foreground mb-spacing-lg">🎯 优化结果</h2>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-background-tertiary rounded w-3/4"></div>
            <div className="h-4 bg-background-tertiary rounded w-1/2"></div>
            <div className="h-4 bg-background-tertiary rounded w-5/6"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!optimizationData) {
    return (
      <div className="card-electric interactive-hover">
        <div className="card-content-standard">
          <h2 className="text-heading-2 text-foreground mb-spacing-lg">🎯 优化结果</h2>
          <div className="text-center py-spacing-xl">
            <div className="text-electric-blue text-4xl mb-4 electric-pulse">📊</div>
            <p className="text-foreground-muted">请先配置报价策略并点击&nbsp;&quot;优化策略&quot;</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card-electric interactive-hover">
      <div className="card-content-standard">
        <div className="flex-between mb-spacing-lg">
          <h2 className="text-heading-2 text-foreground">🎯 优化结果</h2>
          <span className="text-caption text-foreground-muted">
            ID: {optimizationData.optimizationId}
          </span>
        </div>

        {/* 策略信息 */}
        <div className="card-glow p-spacing-md mb-spacing-lg">
          <div className="flex-between mb-spacing-sm">
            <span className="text-body font-medium text-foreground">当前策略:</span>
            <span className="badge-electric">
              {getStrategyLabel(optimizationData.strategy)}
            </span>
          </div>
          <div className="flex-between">
            <span className="text-body font-medium text-foreground">风险评估:</span>
            <span className={`px-3 py-1 text-body-small rounded-full border ${getRiskLevelColor(optimizationData.riskAssessment.level)}`}>
              {optimizationData.riskAssessment.level === 'low' ? '低风险' :
               optimizationData.riskAssessment.level === 'medium' ? '中风险' : '高风险'}
            </span>
          </div>
        </div>

        {/* 建议报价 */}
        <div className="mb-spacing-lg">
          <h3 className="text-heading-3 text-foreground mb-spacing-md">建议报价</h3>
          <div className="card-glow overflow-hidden">
            <table className="w-full">
              <thead className="bg-background-tertiary">
                <tr>
                  <th className="px-4 py-3 text-left text-caption font-medium text-foreground-muted uppercase">
                    电量 (MW)
                  </th>
                  <th className="px-4 py-3 text-left text-caption font-medium text-foreground-muted uppercase">
                    价格 (元/MWh)
                  </th>
                  <th className="px-4 py-3 text-left text-caption font-medium text-foreground-muted uppercase">
                    中标概率
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {optimizationData.suggestedBids.map((bid, index) => (
                  <tr key={index} className="hover:bg-background-hover transition-colors">
                    <td className="px-4 py-3 text-body text-electric-blue font-medium">{bid.quantity}</td>
                    <td className="px-4 py-3 text-body text-electric-green font-medium">¥{bid.price.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-background-tertiary rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-electric-blue to-electric-cyan h-2 rounded-full transition-all duration-300"
                            style={{ width: `${bid.probability * 100}%` }}
                          ></div>
                        </div>
                        <span className="text-caption text-foreground font-medium min-w-[3rem]">
                          {(bid.probability * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 收益预估 */}
        <div className="mb-spacing-lg">
          <div className="card-electric-glass p-spacing-lg hover-glow">
            <div className="flex-between">
              <div>
                <h3 className="text-heading-3 text-electric-green mb-2">预估收益</h3>
                <p className="power-metric-value text-electric-green">
                  ¥{optimizationData.estimatedRevenue.toLocaleString()}
                </p>
              </div>
              <div className="text-electric-green text-4xl electric-pulse">💰</div>
            </div>
          </div>
        </div>

        {/* 替代策略 */}
        <div className="mb-spacing-lg">
          <h3 className="text-heading-3 text-foreground mb-spacing-md">替代策略对比</h3>
          <div className="space-y-3">
            {optimizationData.alternativeStrategies.map((strategy, index) => (
              <div key={index} className="card-glow p-spacing-md hover-lift">
                <div className="flex-between">
                  <span className="text-body font-medium text-foreground">
                    {getStrategyLabel(strategy.name)}
                  </span>
                  <span className="text-body font-semibold text-electric-cyan">
                    ¥{strategy.estimatedRevenue.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button
            onClick={handleSubmitBid}
            className="btn-electric flex-1"
          >
            📤 提交报价
          </button>
          <button
            onClick={fetchLatestOptimization}
            className="btn-electric-outline flex-1"
          >
            🔄 重新优化
          </button>
        </div>

        {/* 计算信息 */}
        <div className="mt-spacing-md text-caption text-foreground-muted text-center">
          计算时间: {optimizationData.computeTime}秒 |
          生成时间: {new Date(optimizationData.timestamp).toLocaleString('zh-CN')}
        </div>
      </div>
    </div>
  )
}

export default OptimizationResult
