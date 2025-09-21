'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { RiskExposureChart } from '@/components/charts'

interface VaRResult {
  confidence_level: number
  var_value: number
  expected_shortfall: number
  method: string
  calculation_date: string
}

interface RiskMetrics {
  portfolio_value: number
  var_95: number
  var_99: number
  volatility: number
  max_drawdown: number
  sharpe_ratio: number
  risk_score: number
  risk_level: 'low' | 'medium' | 'high' | 'critical'
}

interface StressTestResult {
  scenario: string
  impact: number
  probability: number
  description: string
}

const AdvancedRiskManagement = () => {
  const [activeTab, setActiveTab] = useState('var-calculation')
  const [varResults, setVarResults] = useState<VaRResult[]>([])
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null)
  const [stressTestResults, setStressTestResults] = useState<StressTestResult[]>([])
  const [riskExposureData, setRiskExposureData] = useState<Array<{
    time: string;
    var95: number;
    var99: number;
    actualPnL: number;
    riskLimit: number;
  }>>([])
  const [loading, setLoading] = useState(false)

  // 模拟数据生成
  const generateMockVaRResults = (): VaRResult[] => {
    return [
      {
        confidence_level: 0.95,
        var_value: 125000,
        expected_shortfall: 180000,
        method: 'monte_carlo',
        calculation_date: new Date().toISOString()
      },
      {
        confidence_level: 0.99,
        var_value: 220000,
        expected_shortfall: 320000,
        method: 'monte_carlo',
        calculation_date: new Date().toISOString()
      }
    ]
  }

  const generateMockRiskMetrics = (): RiskMetrics => {
    return {
      portfolio_value: 10000000,
      var_95: 125000,
      var_99: 220000,
      volatility: 0.15,
      max_drawdown: 0.08,
      sharpe_ratio: 1.2,
      risk_score: 65.5,
      risk_level: 'medium'
    }
  }

  const generateMockStressTestResults = (): StressTestResult[] => {
    return [
      {
        scenario: '电价暴跌30%',
        impact: -1500000,
        probability: 0.05,
        description: '极端市场条件下电价大幅下跌的影响'
      },
      {
        scenario: '需求激增50%',
        impact: 800000,
        probability: 0.10,
        description: '高需求情况下的收益增长潜力'
      },
      {
        scenario: '系统故障',
        impact: -500000,
        probability: 0.02,
        description: '关键系统故障导致的交易中断损失'
      },
      {
        scenario: '政策变化',
        impact: -300000,
        probability: 0.15,
        description: '监管政策变化对业务的潜在影响'
      }
    ]
  }

  const generateRiskExposureData = () => {
    const data: Array<{
      time: string;
      var95: number;
      var99: number;
      actualPnL: number;
      riskLimit: number;
    }> = []
    const now = new Date()

    for (let i = 23; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000)
      data.push({
        time: time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        var95: 1.2 + Math.random() * 0.8,
        var99: 2.1 + Math.random() * 1.2,
        actualPnL: -0.5 + Math.random() * 2,
        riskLimit: 3.0
      })
    }

    return data
  }

  useEffect(() => {
    // 初始化数据
    setVarResults(generateMockVaRResults())
    setRiskMetrics(generateMockRiskMetrics())
    setStressTestResults(generateMockStressTestResults())
    setRiskExposureData(generateRiskExposureData())
  }, [])

  const handleCalculateVaR = async () => {
    setLoading(true)
    // 模拟API调用
    setTimeout(() => {
      setVarResults(generateMockVaRResults())
      setLoading(false)
    }, 1500)
  }

  const handleStressTest = async () => {
    setLoading(true)
    // 模拟压力测试
    setTimeout(() => {
      setStressTestResults(generateMockStressTestResults())
      setLoading(false)
    }, 2000)
  }

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'success'
      case 'medium': return 'warning'
      case 'high': return 'destructive'
      case 'critical': return 'destructive'
      default: return 'default'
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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(2)}%`
  }

  const tabs = [
    { id: 'var-calculation', label: 'VaR计算引擎', icon: '📊' },
    { id: 'risk-monitoring', label: '实时风险监控', icon: '📈' },
    { id: 'stress-testing', label: '压力测试', icon: '⚡' },
    { id: 'risk-exposure', label: '风险敞口分析', icon: '🎯' }
  ]

  return (
    <div className="space-y-6">
      {/* 风险概览仪表盘 */}
      {riskMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-background-tertiary border border-border hover:bg-background-hover transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-electric-cyan">
                    {formatCurrency(riskMetrics.portfolio_value)}
                  </div>
                  <div className="text-sm text-foreground-muted">投资组合价值</div>
                </div>
                <div className="w-12 h-12 bg-electric-cyan/15 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">💰</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-background-tertiary border-border hover:bg-background-hover transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-electric-orange">
                    {formatCurrency(riskMetrics.var_95)}
                  </div>
                  <div className="text-sm text-foreground-muted">VaR 95%</div>
                </div>
                <div className="w-12 h-12 bg-electric-orange/15 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">⚠️</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-background-tertiary border-border hover:bg-background-hover transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-status-error">
                    {formatCurrency(riskMetrics.var_99)}
                  </div>
                  <div className="text-sm text-foreground-muted">VaR 99%</div>
                </div>
                <div className="w-12 h-12 bg-status-error/15 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🚨</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-background-tertiary border-border hover:bg-background-hover transition-all duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-electric-green"> 
                    {riskMetrics.risk_score.toFixed(1)}
                  </div>
                  <div className="text-sm text-foreground-muted">风险评分</div>
                </div>
                <Badge variant={getRiskLevelColor(riskMetrics.risk_level)}>
                  {getRiskLevelText(riskMetrics.risk_level)}
                </Badge>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* 主要功能标签页 */}
      <Card className="bg-background-tertiary border border-border">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="p-6">
          <TabsList className="grid w-full grid-cols-4">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="flex items-center space-x-2">
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="var-calculation">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-heading-3 text-foreground">VaR计算引擎</h3>
                <Button
                  onClick={handleCalculateVaR}
                  disabled={loading}
                  variant="electric"
                >
                  {loading ? '计算中...' : '重新计算VaR'}
                </Button>
              </div>

              {varResults.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {varResults.map((result, index) => (
                    <Card key={index} className="bg-background-tertiary border border-border">
                      <div className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-body font-medium text-foreground">
                            VaR {(result.confidence_level * 100).toFixed(0)}%
                          </h4>
                          <Badge variant="default">{result.method}</Badge>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">风险价值:</span>
                            <span className="text-status-error font-semibold">
                              {formatCurrency(result.var_value)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">预期损失:</span>
                            <span className="text-electric-orange font-semibold">
                              {formatCurrency(result.expected_shortfall)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">计算时间:</span>
                            <span className="text-foreground">
                              {new Date(result.calculation_date).toLocaleString('zh-CN')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="risk-monitoring">
            <div className="space-y-6">
              <h3 className="text-heading-3 text-foreground">实时风险监控</h3>
              
              {riskMetrics && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="bg-background-tertiary border border-border">
                    <div className="p-6">
                      <h4 className="text-body font-medium text-foreground mb-4">关键风险指标</h4>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">波动率:</span>
                          <span className="text-status-warning font-semibold">
                            {formatPercentage(riskMetrics.volatility)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">最大回撤:</span>
                          <span className="text-status-error font-semibold">
                            {formatPercentage(riskMetrics.max_drawdown)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">夏普比率:</span>
                          <span className="text-status-success font-semibold">
                            {riskMetrics.sharpe_ratio.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Card>

                  <Card className="bg-background-tertiary border border-border">
                    <div className="p-6">
                      <h4 className="text-body font-medium text-foreground mb-4">风险状态</h4>
                      <div className="text-center">
                        <div className="text-4xl font-bold text-electric-cyan mb-2">
                          {riskMetrics.risk_score.toFixed(1)}
                        </div>
                        <Badge 
                          variant={getRiskLevelColor(riskMetrics.risk_level)}
                          className="text-lg px-4 py-2"
                        >
                          {getRiskLevelText(riskMetrics.risk_level)}
                        </Badge>
                        <p className="text-foreground-muted mt-4 text-sm">
                          基于多维度风险指标综合评估
                        </p>
                      </div>
                    </div>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="stress-testing">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-heading-3 text-foreground">压力测试</h3>
                <Button 
                  onClick={handleStressTest}
                  disabled={loading}
                  variant="power"
                >
                  {loading ? '测试中...' : '运行压力测试'}
                </Button>
              </div>

              {stressTestResults.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {stressTestResults.map((result, index) => (
                    <Card key={index} className="bg-background-tertiary border-border">
                      <div className="p-6">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-body font-medium text-foreground">
                            {result.scenario}
                          </h4>
                          <Badge variant={result.impact > 0 ? 'success' : 'destructive'}>
                            {formatPercentage(result.probability)}
                          </Badge>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">预期影响:</span>
                            <span className={`font-semibold ${
                              result.impact > 0 ? 'text-status-success' : 'text-status-error'
                            }`}>
                              {formatCurrency(result.impact)}
                            </span>
                          </div>
                          <p className="text-foreground-secondary text-sm">
                            {result.description}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="risk-exposure">
            <div className="space-y-6">
              <h3 className="text-heading-3 text-foreground">风险敞口分析</h3>
              
              <Card className="bg-background-tertiary border-border">
                <div className="p-6">
                  <RiskExposureChart 
                    data={riskExposureData}
                    height={400}
                    title="24小时风险敞口监控"
                    riskThreshold={5}
                  />
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  )
}

export default AdvancedRiskManagement
