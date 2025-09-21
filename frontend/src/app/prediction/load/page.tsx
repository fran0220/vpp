'use client'

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除（不再使用）
import { StatusBadge } from '@/components/shared'

import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { Zap, TrendingUp,  Settings, Play, Download, AlertCircle } from 'lucide-react'

interface LoadPrediction {
  timestamp: string
  predicted_load: number
  confidence_interval: {
    lower: number
    upper: number
  }
  actual_load?: number
}

interface PredictionModel {
  id: string
  name: string
  type: string
  accuracy: number
  lastTrained: string
  status: 'active' | 'training' | 'inactive'
}

export default function LoadPredictionPage() {
  const [predictions, setPredictions] = useState<LoadPrediction[]>([])
  const [models, setModels] = useState<PredictionModel[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('forecast')
  const [predictionParams, setPredictionParams] = useState({
    horizon: 24,
    model_type: 'lstm_fcn',
    include_weather: true,
    include_historical: true
  })

  // 获取负荷预测数据
  const fetchLoadPredictions = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/advanced-prediction/load-forecast'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(predictionParams)
      })
      const data = await response.json()
      
      if (data.success) {
        setPredictions(data.data.predictions)
      }
    } catch (error) {
      console.error('获取负荷预测失败:', error)
    } finally {
      setLoading(false)
    }
  }, [predictionParams])

  // 获取预测模型列表
  const fetchModels = async () => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/advanced-prediction/models'))
      const data = await response.json()
      
      if (data.success) {
        setModels(data.data.models)
      }
    } catch (error) {
      console.error('获取模型列表失败:', error)
    }
  }

  useEffect(() => {
    fetchModels()
    fetchLoadPredictions()
  }, [fetchLoadPredictions])

  // 运行预测
  const runPrediction = async () => {
    await fetchLoadPredictions()
  }

  // 导出预测结果
  const exportPredictions = async () => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/advanced-prediction/export-forecast'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'excel',
          data: predictions,
          params: predictionParams
        })
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `load_forecast_${new Date().toISOString().split('T')[0]}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('导出失败:', error)
    }
  }

  // 准备图表数据
  const chartData = predictions.map(pred => ({
    time: new Date(pred.timestamp).toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }),
    predicted: pred.predicted_load,
    upper: pred.confidence_interval.upper,
    lower: pred.confidence_interval.lower,
    actual: pred.actual_load
  }))

  const getModelStatusBadge = (status: string) => {
    return (
      <StatusBadge 
        status={status}
        customConfig={{
          active: { label: '运行中', className: 'badge-success' },
          training: { label: '训练中', className: 'badge-warning' },
          inactive: { label: '未激活', className: 'badge-neutral' }
        }}
      />
    )
  }

  const tabs = [
    { id: 'forecast', label: '负荷预测', icon: TrendingUp },
    { id: 'models', label: '模型管理', icon: Settings },
    { id: 'analysis', label: '精度分析', icon: AlertCircle }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 顶部工具条 */}
          <div className="flex justify-end mb-spacing-lg">
            <div className="flex items-center gap-spacing-sm">
              <button
                className="btn-outline button-sm"
                onClick={exportPredictions}
                disabled={predictions.length === 0}
              >
                <Download className="w-4 h-4 mr-2" />
                导出结果
              </button>
              <button
                className="btn-electric button-sm"
                onClick={runPrediction}
                disabled={loading}
              >
                <Play className="w-4 h-4 mr-2" />
                {loading ? '预测中...' : '运行预测'}
              </button>
            </div>
          </div>

          {/* 预测参数配置 */}
          <div className="page-section">
            <div className="card-electric card-content-standard">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
              <Settings className="w-5 h-5 mr-2 text-blue-400" />
              预测参数配置
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">预测时长</label>
                <select
                  value={predictionParams.horizon}
                  onChange={(e) => setPredictionParams(prev => ({ ...prev, horizon: parseInt(e.target.value) }))}
                  className="form-input"
                >
                  <option value={24}>24小时</option>
                  <option value={48}>48小时</option>
                  <option value={72}>72小时</option>
                  <option value={168}>7天</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">预测模型</label>
                <select
                  value={predictionParams.model_type}
                  onChange={(e) => setPredictionParams(prev => ({ ...prev, model_type: e.target.value }))}
                  className="form-input"
                >
                  <option value="lstm_fcn">LSTM-FCN混合模型</option>
                  <option value="transformer">Transformer模型</option>
                  <option value="ensemble">集成模型</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">天气数据</label>
                <div className="flex items-center space-x-2 mt-2">
                  <input
                    type="checkbox"
                    checked={predictionParams.include_weather}
                    onChange={(e) => setPredictionParams(prev => ({ ...prev, include_weather: e.target.checked }))}
                    className="form-checkbox"
                  />
                  <span className="text-foreground-muted">包含天气因素</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">历史数据</label>
                <div className="flex items-center space-x-2 mt-2">
                  <input
                    type="checkbox"
                    checked={predictionParams.include_historical}
                    onChange={(e) => setPredictionParams(prev => ({ ...prev, include_historical: e.target.checked }))}
                    className="form-checkbox"
                  />
                  <span className="text-foreground-muted">使用历史模式</span>
                </div>
              </div>
            </div>
            </div>
          </div>

          {/* 标签页内容 */}
          <div className="page-section">
            <div className="card-electric card-content-standard">
            <CustomTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            <div className="mt-6">
              {activeTab === 'forecast' && (
                <div className="space-y-6">
                  {/* 预测结果图表 */}
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4">负荷预测曲线</h3>
                    {loading ? (
                      <div className="flex items-center justify-center h-96 bg-background-tertiary rounded-lg">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                          <p className="text-foreground-muted">正在生成预测...</p>
                        </div>
                      </div>
                    ) : (
                      <BaseChart
                        data={chartData}
                        type="line"
                        height="400px"
                        options={{
                          xAxis: { dataKey: 'time' },
                          lines: [
                            { dataKey: 'predicted', stroke: '#3b82f6', name: '预测负荷' },
                            { dataKey: 'actual', stroke: '#10b981', name: '实际负荷' },
                            { dataKey: 'upper', stroke: '#6b7280', strokeDasharray: '5 5', name: '置信区间上限' },
                            { dataKey: 'lower', stroke: '#6b7280', strokeDasharray: '5 5', name: '置信区间下限' }
                          ]
                        }}
                      />
                    )}
                  </div>

                  {/* 预测统计 */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="card-electric card-content-standard bg-gradient-to-br from-blue-900/20 to-cyan-900/20 border-blue-500/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-blue-400">峰值负荷</p>
                          <p className="text-xl font-bold text-foreground">
                            {predictions.length > 0 ? Math.max(...predictions.map(p => p.predicted_load)).toFixed(1) : '--'} MW
                          </p>
                        </div>
                        <TrendingUp className="w-8 h-8 text-blue-400" />
                      </div>
                    </div>

                    <div className="card-electric card-content-standard bg-gradient-to-br from-green-900/20 to-emerald-900/20 border-green-500/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-green-400">平均负荷</p>
                          <p className="text-xl font-bold text-foreground">
                            {predictions.length > 0 ? (predictions.reduce((sum, p) => sum + p.predicted_load, 0) / predictions.length).toFixed(1) : '--'} MW
                          </p>
                        </div>
                        <Zap className="w-8 h-8 text-green-400" />
                      </div>
                    </div>

                    <div className="card-electric card-content-standard bg-gradient-to-br from-purple-900/20 to-pink-900/20 border-purple-500/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-purple-400">预测精度</p>
                          <p className="text-xl font-bold text-foreground">
                            {predictions.length > 0 ? '95.2%' : '--'}
                          </p>
                        </div>
                        <AlertCircle className="w-8 h-8 text-purple-400" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'models' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-foreground">预测模型管理</h3>
                    <button className="btn-electric button-sm">
                      <Settings className="w-4 h-4 mr-2" />
                      训练新模型
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {models.map((model) => (
                      <div key={model.id} className="card-electric card-content-standard">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-semibold text-foreground">{model.name}</h4>
                          {getModelStatusBadge(model.status)}
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">模型类型</span>
                            <span className="text-foreground">{model.type}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">预测精度</span>
                            <span className="text-foreground">{model.accuracy.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">最后训练</span>
                            <span className="text-foreground">{new Date(model.lastTrained).toLocaleDateString()}</span>
                          </div>
                        </div>

                        <div className="flex space-x-2 mt-4">
                          <button className="btn-outline button-sm flex-1">
                            配置
                          </button>
                          <button className="btn-electric button-sm flex-1">
                            重新训练
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'analysis' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground">预测精度分析</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="card-electric card-content-standard">
                      <h4 className="text-md font-semibold text-foreground mb-4">误差分析</h4>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">平均绝对误差 (MAE)</span>
                          <span className="text-foreground font-semibold">2.3 MW</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">均方根误差 (RMSE)</span>
                          <span className="text-foreground font-semibold">3.1 MW</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">平均绝对百分比误差 (MAPE)</span>
                          <span className="text-foreground font-semibold">4.8%</span>
                        </div>
                      </div>
                    </div>

                    <div className="card-electric card-content-standard">
                      <h4 className="text-md font-semibold text-foreground mb-4">时段精度</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">峰时段 (8-22点)</span>
                          <StatusBadge status="success" customConfig={{ success: { label: '96.2%', className: 'badge-success' } }} />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">谷时段 (23-7点)</span>
                          <StatusBadge status="success" customConfig={{ success: { label: '94.1%', className: 'badge-success' } }} />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">工作日</span>
                          <StatusBadge status="success" customConfig={{ success: { label: '95.8%', className: 'badge-success' } }} />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">周末</span>
                          <StatusBadge status="warning" customConfig={{ warning: { label: '92.3%', className: 'badge-warning' } }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
