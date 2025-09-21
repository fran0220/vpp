'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { MarketPriceChart } from '@/components/charts'

interface PredictionModel {
  type: string
  name: string
  accuracy: number
  status: 'trained' | 'training' | 'untrained'
  lastTrained?: string
}

interface PredictionResult {
  model_type: string
  prediction_time: string
  horizon_hours: number
  predicted_prices: number[]
  confidence_intervals: [number, number][]
  accuracy_metrics: {
    mae: number
    rmse: number
    mape: number
    r2_score: number
  }
  feature_importance: Record<string, number>
  model_performance: {
    prediction_accuracy: number
    model_confidence: number
  }
}

const PricePredictionSystem = () => {
  const [activeTab, setActiveTab] = useState('prediction')
  const [models, setModels] = useState<PredictionModel[]>([])
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState('ensemble')
  const [predictionHorizon, setPredictionHorizon] = useState(24)

  // 模拟模型状态
  const generateMockModels = (): PredictionModel[] => {
    return [
      {
        type: 'bp_neural_network',
        name: 'BP神经网络',
        accuracy: 89.5,
        status: 'trained',
        lastTrained: '2024-01-15 14:30:00'
      },
      {
        type: 'lstm_fcn',
        name: 'LSTM-FCN混合模型',
        accuracy: 91.2,
        status: 'trained',
        lastTrained: '2024-01-15 16:45:00'
      },
      {
        type: 'ensemble',
        name: '集成学习模型',
        accuracy: 92.8,
        status: 'trained',
        lastTrained: '2024-01-16 09:15:00'
      }
    ]
  }

  // 生成模拟预测结果
  const generateMockPrediction = (modelType: string, horizon: number): PredictionResult => {
    const basePrice = 550
    const predicted_prices = Array.from({ length: horizon }, (_, i) => {
      const hour = (new Date().getHours() + i) % 24
      const peakFactor = hour >= 8 && hour <= 22 ? 1.2 : 0.8
      const randomFactor = 0.9 + Math.random() * 0.2
      return Math.round(basePrice * peakFactor * randomFactor * 100) / 100
    })

    const confidence_intervals: [number, number][] = predicted_prices.map(price => [
      Math.round((price * 0.95) * 100) / 100,
      Math.round((price * 1.05) * 100) / 100
    ])

    const accuracyMap = {
      'bp_neural_network': 89.5,
      'lstm_fcn': 91.2,
      'ensemble': 92.8
    }

    return {
      model_type: modelType,
      prediction_time: new Date().toISOString(),
      horizon_hours: horizon,
      predicted_prices,
      confidence_intervals,
      accuracy_metrics: {
        mae: 12.3,
        rmse: 18.7,
        mape: 4.67,
        r2_score: 0.892
      },
      feature_importance: {
        'historical_prices': 0.35,
        'load_demand': 0.25,
        'temperature': 0.15,
        'fuel_prices': 0.12,
        'market_conditions': 0.08,
        'time_of_day': 0.05
      },
      model_performance: {
        prediction_accuracy: accuracyMap[modelType as keyof typeof accuracyMap] || 90,
        model_confidence: 92.1
      }
    }
  }

  useEffect(() => {
    setModels(generateMockModels())
  }, [])

  const handlePredict = async () => {
    setLoading(true)
    
    // 模拟API调用
    setTimeout(() => {
      const result = generateMockPrediction(selectedModel, predictionHorizon)
      setPredictionResult(result)
      setLoading(false)
    }, 2000)
  }

  const handleTrainModel = async (modelType: string) => {
    setLoading(true)
    
    // 模拟模型训练
    setTimeout(() => {
      setModels(prev =>
        prev.map(model =>
          model.type === modelType
            ? { ...model, status: 'trained', lastTrained: new Date().toLocaleString('zh-CN') }
            : model
        )
      )
      setLoading(false)
    }, 3000)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'trained': return 'success'
      case 'training': return 'warning'
      case 'untrained': return 'destructive'
      default: return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'trained': return '已训练'
      case 'training': return '训练中'
      case 'untrained': return '未训练'
      default: return status
    }
  }

  const getModelIcon = (type: string) => {
    switch (type) {
      case 'bp_neural_network': return '🧠'
      case 'lstm_fcn': return '🔗'
      case 'ensemble': return '🎯'
      default: return '🤖'
    }
  }

  const formatChartData = () => {
    if (!predictionResult) return []

    return predictionResult.predicted_prices.map((price, index) => {
      const time = new Date()
      time.setHours(time.getHours() + index)

      return {
        time: time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        dayAheadPrice: price,
        realtimePrice: predictionResult.confidence_intervals[index][0],
        clearingPrice: predictionResult.confidence_intervals[index][1]
      }
    })
  }

  const tabs = [
    { id: 'prediction', label: '电价预测', icon: '🔮' },
    { id: 'models', label: '模型管理', icon: '🧠' },
    { id: 'analysis', label: '预测分析', icon: '📊' },
    { id: 'history', label: '历史记录', icon: '📜' }
  ]

  return (
    <div className="space-y-6">
      {/* 系统概览 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground">
                {models.filter(m => m.status === 'trained').length}
              </div>
              <div className="text-sm text-foreground-muted">已训练模型</div>
            </div>
            <div className="w-12 h-12 bg-background-secondary rounded-lg flex items-center justify-center">
              <span className="text-2xl">🧠</span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground">
                {models.length > 0 ? Math.max(...models.map(m => m.accuracy)).toFixed(1) : '0'}%
              </div>
              <div className="text-sm text-foreground-muted">最高准确率</div>
            </div>
            <div className="w-12 h-12 bg-background-secondary rounded-lg flex items-center justify-center">
              <span className="text-2xl">🎯</span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground">
                {predictionResult ? predictionResult.horizon_hours : 24}h
              </div>
              <div className="text-sm text-foreground-muted">预测时长</div>
            </div>
            <div className="w-12 h-12 bg-background-secondary rounded-lg flex items-center justify-center">
              <span className="text-2xl">⏰</span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground">
                {predictionResult ? predictionResult.model_performance.model_confidence.toFixed(1) : '92.1'}%
              </div>
              <div className="text-sm text-foreground-muted">模型置信度</div>
            </div>
            <div className="w-12 h-12 bg-background-secondary rounded-lg flex items-center justify-center">
              <span className="text-2xl">📈</span>
            </div>
          </div>
        </Card>
      </div>

      {/* 主要功能标签页 */}
      <Card className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex space-x-1 mb-6 bg-background-secondary p-1 rounded-lg">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  activeTab === tab.id 
                    ? 'bg-background text-foreground shadow-sm' 
                    : 'text-foreground-muted hover:text-foreground'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab === 'prediction' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-foreground">电价预测</h3>
              </div>

              {/* 预测配置 */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4">预测配置</h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      预测模型
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="form-input"
                    >
                      <option value="ensemble">集成模型（推荐）</option>
                      <option value="bp_neural_network">BP神经网络</option>
                      <option value="lstm_fcn">LSTM-FCN模型</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      预测时长（小时）
                    </label>
                    <input
                      type="number"
                      value={predictionHorizon}
                      onChange={(e) => setPredictionHorizon(parseInt(e.target.value))}
                      min="1"
                      max="168"
                      className="form-input"
                    />
                  </div>

                  <div className="flex items-end">
                    <Button
                      onClick={handlePredict}
                      disabled={loading}
                      className="w-full"
                    >
                      {loading ? '预测中...' : '开始预测'}
                    </Button>
                  </div>
                </div>
              </Card>

              {/* 预测结果 */}
              {predictionResult && (
                <Card className="p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">预测结果</h4>
                    
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                      <div className="h-80">
                        <MarketPriceChart 
                          data={formatChartData()}
                          height={320}
                          title={`${predictionHorizon}小时电价预测`}
                        />
                      </div>
                    </div>
                      
                    <div className="space-y-4">
                      <div className="bg-background-secondary rounded-lg p-4">
                        <h5 className="font-medium text-foreground mb-3">预测指标</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">准确率:</span>
                            <span className="text-foreground font-semibold">
                              {predictionResult.model_performance.prediction_accuracy.toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">平均绝对误差:</span>
                            <span className="text-foreground">
                              {predictionResult.accuracy_metrics.mae.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">均方根误差:</span>
                            <span className="text-foreground">
                              {predictionResult.accuracy_metrics.rmse.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">R²得分:</span>
                            <span className="text-foreground font-semibold">
                              {predictionResult.accuracy_metrics.r2_score.toFixed(3)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-background-secondary rounded-lg p-4">
                        <h5 className="font-medium text-foreground mb-3">特征重要性</h5>
                        <div className="space-y-2">
                          {Object.entries(predictionResult.feature_importance)
                            .sort(([,a], [,b]) => b - a)
                            .slice(0, 5)
                            .map(([feature, importance]) => (
                              <div key={feature} className="flex items-center justify-between">
                                <span className="text-foreground-muted text-sm">{feature}:</span>
                                <div className="flex items-center space-x-2">
                                  <div className="w-16 bg-border rounded-full h-2">
                                    <div 
                                      className="bg-accent h-2 rounded-full" 
                                      style={{ width: `${importance * 100}%` }}
                                    ></div>
                                  </div>
                                  <span className="text-foreground text-sm">
                                    {(importance * 100).toFixed(1)}%
                                  </span>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'models' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-foreground">模型管理</h3>
                <Button>
                  导入新模型
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {models.map((model) => (
                  <Card key={model.type} className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="text-2xl">
                          {getModelIcon(model.type)}
                        </div>
                        <div>
                          <h4 className="text-lg font-medium text-foreground">
                            {model.name}
                          </h4>
                          <p className="text-foreground-muted text-sm">
                            {model.type}
                          </p>
                        </div>
                      </div>
                      <Badge variant={getStatusColor(model.status)}>
                        {getStatusText(model.status)}
                      </Badge>
                    </div>

                    <div className="space-y-3 mb-4">
                      <div className="flex justify-between">
                        <span className="text-foreground-muted text-sm">准确率:</span>
                        <span className="text-foreground font-semibold">
                          {model.accuracy.toFixed(1)}%
                        </span>
                      </div>
                      {model.lastTrained && (
                        <div className="flex justify-between">
                          <span className="text-foreground-muted text-sm">最后训练:</span>
                          <span className="text-foreground text-sm">
                            {new Date(model.lastTrained).toLocaleString('zh-CN')}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <Button
                        onClick={() => handleTrainModel(model.type)}
                        disabled={loading}
                        className="flex-1"
                      >
                        {loading ? '训练中...' : '重新训练'}
                      </Button>
                      <Button variant="outline" className="px-4">
                        配置
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'analysis' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-foreground">预测分析</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">模型性能对比</h4>
                  <div className="h-64 flex items-center justify-center text-foreground-muted">
                    <div className="text-center">
                      <div className="text-4xl mb-2">📊</div>
                      <p>模型性能对比图表</p>
                      <p className="text-sm mt-1">显示各模型的准确率和误差对比</p>
                    </div>
                  </div>
                </Card>

                <Card className="p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">预测误差分析</h4>
                  <div className="h-64 flex items-center justify-center text-foreground-muted">
                    <div className="text-center">
                      <div className="text-4xl mb-2">📈</div>
                      <p>误差分布图</p>
                      <p className="text-sm mt-1">分析预测误差的分布和趋势</p>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-foreground">预测历史</h3>
              
              <Card className="p-6">
                <div className="text-center py-12 text-foreground-muted">
                  <div className="text-4xl mb-4">📜</div>
                  <h4 className="text-lg font-medium mb-2">预测历史记录</h4>
                  <p className="text-sm">显示历史预测记录和准确性分析</p>
                </div>
              </Card>
            </div>
          )}
        </Tabs>
      </Card>
    </div>
  )
}

export default PricePredictionSystem