'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import PageHeader from '@/components/shared/PageHeader'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  Brain, 
  Settings, 
  Play, 
  Pause, 
  Trash2, 
   
   
  TrendingUp, 
  Clock, 
  Cpu,
  Database,
  CheckCircle,
  AlertTriangle,
  XCircle
} from 'lucide-react'

interface PredictionModel {
  id: string
  name: string
  type: 'bp_neural_network' | 'lstm_fcn' | 'transformer' | 'ensemble'
  status: 'active' | 'training' | 'inactive' | 'error'
  accuracy: number
  lastTrained: string
  trainingTime: number
  parameters: {
    epochs: number
    batchSize: number
    learningRate: number
    hiddenLayers: number
  }
  performance: {
    mae: number
    rmse: number
    mape: number
    r2: number
  }
  trainingHistory: Array<{
    epoch: number
    loss: number
    accuracy: number
    val_loss: number
    val_accuracy: number
  }>
}

interface TrainingConfig {
  modelType: string
  epochs: number
  batchSize: number
  learningRate: number
  hiddenLayers: number
  trainingPeriodDays: number
}

export default function ModelManagementPage() {
  const [models, setModels] = useState<PredictionModel[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('models')
  const [selectedModel, setSelectedModel] = useState<PredictionModel | null>(null)
  const [_showTrainingModal, _setShowTrainingModal] = useState(false)
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>({
    modelType: 'bp_neural_network',
    epochs: 100,
    batchSize: 32,
    learningRate: 0.001,
    hiddenLayers: 3,
    trainingPeriodDays: 30
  })

  // 获取模型列表
  const fetchModels = async () => {
    try {
      setLoading(true)
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/advanced-prediction/models'))
      const data = await response.json()
      
      if (data.success) {
        setModels(data.data.models)
      }
    } catch (error) {
      console.error('获取模型列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 训练新模型
  const trainModel = async () => {
    try {
      setLoading(true)
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/prediction/train-model'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trainingConfig)
      })
      const data = await response.json()
      
      if (data.success) {
        _setShowTrainingModal(false)
        await fetchModels()
      }
    } catch (error) {
      console.error('模型训练失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 删除模型
  const deleteModel = async (modelId: string) => {
    if (!confirm('确定要删除这个模型吗？')) return
    
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl(`/api/advanced-prediction/models/${modelId}`), {
        method: 'DELETE'
      })
      
      if (response.ok) {
        await fetchModels()
      }
    } catch (error) {
      console.error('删除模型失败:', error)
    }
  }

  // 激活/停用模型
  const toggleModelStatus = async (modelId: string, newStatus: string) => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/advanced-prediction/models/${modelId}/status'), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      
      if (response.ok) {
        await fetchModels()
      }
    } catch (error) {
      console.error('更新模型状态失败:', error)
    }
  }

  useEffect(() => {
    fetchModels()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-5 h-5 text-status-success" />
      case 'training':
        return <Clock className="w-5 h-5 text-status-warning animate-pulse" />
      case 'inactive':
        return <Pause className="w-5 h-5 text-foreground-muted" />
      case 'error':
        return <XCircle className="w-5 h-5 text-status-error" />
      default:
        return <AlertTriangle className="w-5 h-5 text-foreground-muted" />
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: '运行中', variant: 'success' as const },
      training: { label: '训练中', variant: 'warning' as const },
      inactive: { label: '未激活', variant: 'secondary' as const },
      error: { label: '错误', variant: 'destructive' as const }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getModelTypeLabel = (type: string) => {
    const typeLabels = {
      bp_neural_network: 'BP神经网络',
      lstm_fcn: 'LSTM-FCN混合',
      transformer: 'Transformer',
      ensemble: '集成模型'
    }
    return typeLabels[type as keyof typeof typeLabels] || type
  }

  const tabs = [
    { id: 'models', label: '模型列表', icon: Brain },
    { id: 'training', label: '模型训练', icon: Settings },
    { id: 'performance', label: '性能分析', icon: TrendingUp }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="page-section">
            <PageHeader 
              title="模型管理"
              subtitle="AI预测模型的训练、管理与性能监控"
              icon={Brain}
              actions={
                <Button
                  variant="electric"
                  onClick={() => _setShowTrainingModal(true)}
                >
                  <Brain className="w-4 h-4 mr-2" />
                  训练新模型
                </Button>
              }
            />
          </div>

          {/* 模型概览统计 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-caption text-foreground-muted">总模型数</p>
                    <p className="text-2xl font-bold text-foreground">{models.length}</p>
                  </div>
                  <Brain className="w-8 h-8 text-electric-purple" />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-caption text-foreground-muted">运行中</p>
                    <p className="text-2xl font-bold text-foreground">
                      {models.filter(m => m.status === 'active').length}
                    </p>
                  </div>
                  <CheckCircle className="w-8 h-8 text-status-success" />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-caption text-foreground-muted">训练中</p>
                    <p className="text-2xl font-bold text-foreground">
                      {models.filter(m => m.status === 'training').length}
                    </p>
                  </div>
                  <Clock className="w-8 h-8 text-status-warning" />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-caption text-foreground-muted">平均精度</p>
                    <p className="text-2xl font-bold text-foreground">
                      {models.length > 0 ? (models.reduce((sum, m) => sum + m.accuracy, 0) / models.length).toFixed(1) : 0}%
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-electric-blue" />
                </div>
              </Card>
            </div>
          </div>

          {/* 标签页内容 */}
          <div className="page-section">
            <Card className="p-6">
            <CustomTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            <div className="mt-6">
              {activeTab === 'models' && (
                <div className="space-y-6">
                  {loading ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-electric-blue mx-auto mb-4"></div>
                        <p className="text-foreground-muted">加载模型列表...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {models.map((model) => (
                        <Card key={model.id} className="p-6 hover:bg-background-hover transition-colors">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-3">
                              {getStatusIcon(model.status)}
                              <h3 className="text-heading-4 text-foreground">{model.name}</h3>
                            </div>
                            {getStatusBadge(model.status)}
                          </div>

                          <div className="space-y-3 mb-4">
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">模型类型</span>
                              <span className="text-foreground">{getModelTypeLabel(model.type)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">预测精度</span>
                              <span className="text-foreground font-semibold">{model.accuracy.toFixed(1)}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">最后训练</span>
                              <span className="text-foreground">{new Date(model.lastTrained).toLocaleDateString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-foreground-muted">训练时长</span>
                              <span className="text-foreground">{Math.round(model.trainingTime / 60)}分钟</span>
                            </div>
                          </div>

                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedModel(model)}
                              className="flex-1"
                            >
                              <Settings className="w-4 h-4 mr-1" />
                              详情
                            </Button>
                            <Button
                              variant={model.status === 'active' ? 'secondary' : 'power'}
                              size="sm"
                              onClick={() => toggleModelStatus(model.id, model.status === 'active' ? 'inactive' : 'active')}
                              disabled={model.status === 'training'}
                            >
                              {model.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => deleteModel(model.id)}
                              disabled={model.status === 'training'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'training' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h3 className="text-heading-4 text-foreground mb-spacing-md">训练配置</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-body-small text-foreground-secondary mb-spacing-xs">模型类型</label>
                          <select
                            value={trainingConfig.modelType}
                            onChange={(e) => setTrainingConfig(prev => ({ ...prev, modelType: e.target.value }))}
                            className="select-base"
                          >
                            <option value="bp_neural_network">BP神经网络</option>
                            <option value="lstm_fcn">LSTM-FCN混合</option>
                            <option value="transformer">Transformer</option>
                            <option value="ensemble">集成模型</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-body-small text-foreground-secondary mb-spacing-xs">训练轮数</label>
                            <Input
                              type="number"
                              value={trainingConfig.epochs}
                              onChange={(e) => setTrainingConfig(prev => ({ ...prev, epochs: parseInt(e.target.value) }))}
                              min={10}
                              max={1000}
                            />
                          </div>
                          <div>
                            <label className="block text-body-small text-foreground-secondary mb-spacing-xs">批次大小</label>
                            <Input
                              type="number"
                              value={trainingConfig.batchSize}
                              onChange={(e) => setTrainingConfig(prev => ({ ...prev, batchSize: parseInt(e.target.value) }))}
                              min={8}
                              max={128}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-body-small text-foreground-secondary mb-spacing-xs">学习率</label>
                            <Input
                              type="number"
                              step="0.0001"
                              value={trainingConfig.learningRate}
                              onChange={(e) => setTrainingConfig(prev => ({ ...prev, learningRate: parseFloat(e.target.value) }))}
                              min={0.0001}
                              max={0.1}
                            />
                          </div>
                          <div>
                            <label className="block text-body-small text-foreground-secondary mb-spacing-xs">隐藏层数</label>
                            <Input
                              type="number"
                              value={trainingConfig.hiddenLayers}
                              onChange={(e) => setTrainingConfig(prev => ({ ...prev, hiddenLayers: parseInt(e.target.value) }))}
                              min={1}
                              max={10}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-body-small text-foreground-secondary mb-spacing-xs">训练数据天数</label>
                          <Input
                            type="number"
                            value={trainingConfig.trainingPeriodDays}
                            onChange={(e) => setTrainingConfig(prev => ({ ...prev, trainingPeriodDays: parseInt(e.target.value) }))}
                            min={7}
                            max={365}
                          />
                        </div>

                        <Button
                          variant="electric"
                          onClick={trainModel}
                          disabled={loading}
                          className="w-full"
                        >
                          <Brain className="w-4 h-4 mr-2" />
                          {loading ? '训练中...' : '开始训练'}
                        </Button>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h3 className="text-heading-4 text-foreground mb-spacing-md">训练进度</h3>
                      <div className="space-y-4">
                        <div className="text-center py-spacing-lg text-foreground-muted">
                          <Cpu className="w-12 h-12 mx-auto mb-2" />
                          <p>暂无正在进行的训练任务</p>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'performance' && (
                <div className="space-y-6">
                  {selectedModel ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <Card className="p-6">
                        <h3 className="text-heading-4 text-foreground mb-spacing-md">性能指标</h3>
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-foreground-muted">平均绝对误差 (MAE)</span>
                            <span className="text-foreground font-semibold">{selectedModel.performance.mae.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-foreground-muted">均方根误差 (RMSE)</span>
                            <span className="text-foreground font-semibold">{selectedModel.performance.rmse.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-foreground-muted">平均绝对百分比误差 (MAPE)</span>
                            <span className="text-foreground font-semibold">{selectedModel.performance.mape.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-foreground-muted">决定系数 (R²)</span>
                            <span className="text-foreground font-semibold">{selectedModel.performance.r2.toFixed(3)}</span>
                          </div>
                        </div>
                      </Card>

                      <Card className="p-6">
                        <h3 className="text-heading-4 text-foreground mb-spacing-md">训练历史</h3>
                        <BaseChart
                          data={selectedModel.trainingHistory}
                          type="line"
                          height="300px"
                          options={{
                            xAxis: { dataKey: 'epoch' },
                            lines: [
                              { dataKey: 'loss', stroke: '#ef4444', name: '训练损失' },
                              { dataKey: 'val_loss', stroke: '#f97316', name: '验证损失' }
                            ]
                          }}
                        />
                      </Card>
                    </div>
                  ) : (
                    <div className="text-center py-spacing-xl text-foreground-muted">
                      <Database className="w-16 h-16 mx-auto mb-4" />
                      <p>请从模型列表中选择一个模型查看性能分析</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            </Card>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
