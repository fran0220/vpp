'use client'

import { useState } from 'react'

interface CostCurvePoint {
  power: number
  price: number
}

const BiddingForm = () => {
  const [formData, setFormData] = useState({
    unitId: 'UNIT-001',
    strategy: 'balanced',
    strategyTemplate: '',
    riskTolerance: 'medium',
    marketCondition: 'normal'
  })

  const [costCurve, setCostCurve] = useState<CostCurvePoint[]>([
    { power: 100, price: 450 },
    { power: 200, price: 500 },
    { power: 300, price: 550 }
  ])

  const [isOptimizing, setIsOptimizing] = useState(false)

  const strategies = [
    { value: 'conservative', label: '保守策略', description: '成本加成模式，确保基本收益' },
    { value: 'balanced', label: '平衡策略', description: '风险收益平衡，适应性调整' },
    { value: 'aggressive', label: '激进策略', description: '市场跟随模式，追求最大收益' }
  ]

  const riskTolerances = [
    { value: 'low', label: '低风险' },
    { value: 'medium', label: '中风险' },
    { value: 'high', label: '高风险' }
  ]

  const marketConditions = [
    { value: 'normal', label: '正常' },
    { value: 'volatile', label: '波动' },
    { value: 'crisis', label: '危机' }
  ]

  const handleCostCurveChange = (index: number, field: 'power' | 'price', value: number) => {
    const newCostCurve = [...costCurve]
    newCostCurve[index][field] = value
    setCostCurve(newCostCurve)
  }

  const addCostCurvePoint = () => {
    const lastPoint = costCurve[costCurve.length - 1]
    setCostCurve([...costCurve, { power: lastPoint.power + 100, price: lastPoint.price + 50 }])
  }

  const removeCostCurvePoint = (index: number) => {
    if (costCurve.length > 1) {
      setCostCurve(costCurve.filter((_, i) => i !== index))
    }
  }

  const handleOptimize = async () => {
    setIsOptimizing(true)
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl('/api/trading/optimize'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          costCurve: costCurve.map(point => ({ power: point.power, price: point.price }))
        })
      })
      
      if (response.ok) {
        const result = await response.json()
        // 这里可以通过状态管理或回调传递结果给 OptimizationResult 组件
        console.log('优化结果:', result)
      }
    } catch (_error) {
      console.error('Failed to optimize bidding strategy:', _error)
    } finally {
      setIsOptimizing(false)
    }
  }

  return (
    <div className="card-electric interactive-hover">
      <div className="card-content-standard">
        <h2 className="text-heading-2 text-foreground mb-spacing-lg flex-start">
          💰 报价策略配置
        </h2>

        <form className="form-section">
        {/* 机组选择 */}
        <div className="form-group">
          <label className="form-label">
            机组选择
          </label>
          <select
            value={formData.unitId}
            onChange={(e) => setFormData({ ...formData, unitId: e.target.value })}
            className="select-base"
          >
            <option value="UNIT-001">UNIT-001 (火电机组)</option>
            <option value="UNIT-002">UNIT-002 (水电机组)</option>
            <option value="UNIT-003">UNIT-003 (风电机组)</option>
          </select>
        </div>

        {/* 策略选择 */}
        <div className="form-group">
          <label className="form-label">
            报价策略
          </label>
          <div className="space-y-3">
            {strategies.map((strategy) => (
              <label key={strategy.value} className="radio-group hover-lift">
                <input
                  type="radio"
                  name="strategy"
                  value={strategy.value}
                  checked={formData.strategy === strategy.value}
                  onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
                  className="radio-input"
                />
                <div className="radio-content">
                  <div className="text-body font-medium text-foreground">{strategy.label}</div>
                  <div className="text-body-small text-foreground-muted">{strategy.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* 风险承受度 */}
        <div className="form-group">
          <label className="form-label">
            风险承受度
          </label>
          <select
            value={formData.riskTolerance}
            onChange={(e) => setFormData({ ...formData, riskTolerance: e.target.value })}
            className="select-base"
          >
            {riskTolerances.map((risk) => (
              <option key={risk.value} value={risk.value}>{risk.label}</option>
            ))}
          </select>
        </div>

        {/* 市场条件 */}
        <div className="form-group">
          <label className="form-label">
            市场条件
          </label>
          <select
            value={formData.marketCondition}
            onChange={(e) => setFormData({ ...formData, marketCondition: e.target.value })}
            className="select-base"
          >
            {marketConditions.map((condition) => (
              <option key={condition.value} value={condition.value}>{condition.label}</option>
            ))}
          </select>
        </div>

        {/* 成本曲线 */}
        <div className="form-group">
          <div className="flex-between mb-spacing-md">
            <label className="form-label">
              成本曲线 (量-价对)
            </label>
            <button
              type="button"
              onClick={addCostCurvePoint}
              className="btn-ghost-electric button-sm"
            >
              + 添加点
            </button>
          </div>
          <div className="space-y-3">
            {costCurve.map((point, index) => (
              <div key={index} className="card-glow p-spacing-sm hover-lift">
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <input
                      type="number"
                      placeholder="电量 (MW)"
                      value={point.power}
                      onChange={(e) => handleCostCurveChange(index, 'power', Number(e.target.value))}
                      className="form-input"
                    />
                  </div>
                  <div className="flex-1">
                    <input
                      type="number"
                      placeholder="价格 (元/MWh)"
                      value={point.price}
                      onChange={(e) => handleCostCurveChange(index, 'price', Number(e.target.value))}
                      className="form-input"
                    />
                  </div>
                  {costCurve.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCostCurvePoint(index)}
                      className="text-electric-red hover:text-electric-orange transition-colors p-2"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button
            type="button"
            onClick={handleOptimize}
            disabled={isOptimizing}
            className={`btn-electric flex-1 ${isOptimizing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isOptimizing ? '优化中...' : '🎯 优化策略'}
          </button>
          <button
            type="button"
            className="btn-electric-outline flex-1"
          >
            💾 保存模板
          </button>
        </div>
      </form>
      </div>
    </div>
  )
}

export default BiddingForm
