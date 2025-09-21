'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

interface DataSource {
  id: string
  name: string
  type: 'price' | 'load' | 'weather' | 'news'
  url: string
  status: 'active' | 'inactive' | 'error'
  lastUpdate: string
  updateFrequency: string
  dataQuality: number
  recordsCollected: number
}

interface CollectionTask {
  id: string
  name: string
  sources: string[]
  schedule: string
  status: 'running' | 'stopped' | 'error'
  lastRun: string
  nextRun: string
  successRate: number
}

interface DataQualityMetric {
  source: string
  completeness: number
  accuracy: number
  timeliness: number
  consistency: number
  overall: number
}

const MarketDataCollection = () => {
  const [activeTab, setActiveTab] = useState('sources')
  const [dataSources, setDataSources] = useState<DataSource[]>([])
  const [collectionTasks, setCollectionTasks] = useState<CollectionTask[]>([])
  const [qualityMetrics, setQualityMetrics] = useState<DataQualityMetric[]>([])
  const [loading, setLoading] = useState(false)

  // 模拟数据源
  const generateMockDataSources = (): DataSource[] => {
    return [
      {
        id: 'zj-exchange',
        name: '浙江电力交易中心',
        type: 'price',
        url: 'https://mock-api.zj-exchange.com/prices',
        status: 'active',
        lastUpdate: '2025-06-22 14:30:00',
        updateFrequency: '15分钟',
        dataQuality: 95.2,
        recordsCollected: 2847
      },
      {
        id: 'national-grid',
        name: '国家电网负荷数据',
        type: 'load',
        url: 'https://mock-api.sgcc.com/load',
        status: 'active',
        lastUpdate: '2025-06-22 14:25:00',
        updateFrequency: '5分钟',
        dataQuality: 98.7,
        recordsCollected: 8521
      },
      {
        id: 'weather-service',
        name: '气象数据服务',
        type: 'weather',
        url: 'https://mock-api.weather.com/data',
        status: 'active',
        lastUpdate: '2025-06-22 14:20:00',
        updateFrequency: '1小时',
        dataQuality: 92.1,
        recordsCollected: 1456
      },
      {
        id: 'energy-news',
        name: '能源新闻监控',
        type: 'news',
        url: 'https://mock-api.energy-news.com/feed',
        status: 'inactive',
        lastUpdate: '2025-06-22 12:00:00',
        updateFrequency: '30分钟',
        dataQuality: 87.3,
        recordsCollected: 342
      }
    ]
  }

  // 模拟采集任务
  const generateMockTasks = (): CollectionTask[] => {
    return [
      {
        id: 'task-price-monitor',
        name: '电价实时监控',
        sources: ['zj-exchange'],
        schedule: '每15分钟',
        status: 'running',
        lastRun: '2025-06-22 14:30:00',
        nextRun: '2025-06-22 14:45:00',
        successRate: 98.5
      },
      {
        id: 'task-load-forecast',
        name: '负荷预测数据采集',
        sources: ['national-grid', 'weather-service'],
        schedule: '每小时',
        status: 'running',
        lastRun: '2025-06-22 14:00:00',
        nextRun: '2025-06-22 15:00:00',
        successRate: 96.2
      },
      {
        id: 'task-market-analysis',
        name: '市场分析数据汇总',
        sources: ['zj-exchange', 'energy-news'],
        schedule: '每日 08:00',
        status: 'stopped',
        lastRun: '2025-06-22 08:00:00',
        nextRun: '2025-06-23 08:00:00',
        successRate: 94.7
      }
    ]
  }

  // 模拟数据质量指标
  const generateMockQualityMetrics = (): DataQualityMetric[] => {
    return [
      {
        source: '浙江电力交易中心',
        completeness: 95.2,
        accuracy: 97.8,
        timeliness: 94.5,
        consistency: 96.1,
        overall: 95.9
      },
      {
        source: '国家电网负荷数据',
        completeness: 98.7,
        accuracy: 99.1,
        timeliness: 97.3,
        consistency: 98.9,
        overall: 98.5
      },
      {
        source: '气象数据服务',
        completeness: 92.1,
        accuracy: 94.3,
        timeliness: 89.7,
        consistency: 93.2,
        overall: 92.3
      },
      {
        source: '能源新闻监控',
        completeness: 87.3,
        accuracy: 85.6,
        timeliness: 91.2,
        consistency: 88.4,
        overall: 88.1
      }
    ]
  }

  useEffect(() => {
    setDataSources(generateMockDataSources())
    setCollectionTasks(generateMockTasks())
    setQualityMetrics(generateMockQualityMetrics())
  }, [])

  const handleStartTask = async (taskId: string) => {
    setLoading(true)
    setTimeout(() => {
      setCollectionTasks(prev =>
        prev.map(task =>
          task.id === taskId
            ? { ...task, status: 'running', lastRun: new Date().toLocaleString('zh-CN') }
            : task
        )
      )
      setLoading(false)
    }, 1000)
  }

  const handleStopTask = async (taskId: string) => {
    setLoading(true)
    setTimeout(() => {
      setCollectionTasks(prev =>
        prev.map(task =>
          task.id === taskId ? { ...task, status: 'stopped' } : task
        )
      )
      setLoading(false)
    }, 1000)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'running': return 'success'
      case 'inactive':
      case 'stopped': return 'warning'
      case 'error': return 'destructive'
      default: return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return '活跃'
      case 'inactive': return '非活跃'
      case 'running': return '运行中'
      case 'stopped': return '已停止'
      case 'error': return '错误'
      default: return status
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'price': return '💰'
      case 'load': return '⚡'
      case 'weather': return '🌤️'
      case 'news': return '📰'
      default: return '📊'
    }
  }

  const getQualityColor = (quality: number) => {
    if (quality >= 95) return 'text-green-400'
    if (quality >= 90) return 'text-yellow-400'
    if (quality >= 80) return 'text-orange-400'
    return 'text-red-400'
  }

  const tabs = [
    { id: 'sources', label: '数据源管理', icon: '🌐' },
    { id: 'tasks', label: '采集任务', icon: '⚙️' },
    { id: 'quality', label: '数据质量', icon: '📊' },
    { id: 'monitoring', label: '实时监控', icon: '📈' }
  ]

  return (
    <div className="space-y-6">
      {/* 系统概览统计 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-all duration-300">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-cyan-400">
                  {dataSources.filter(s => s.status === 'active').length}
                </div>
                <div className="text-sm text-slate-400">活跃数据源</div>
              </div>
              <div className="w-12 h-12 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">🌐</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-all duration-300">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-green-400">
                  {collectionTasks.filter(t => t.status === 'running').length}
                </div>
                <div className="text-sm text-slate-400">运行中任务</div>
              </div>
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">⚙️</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-all duration-300">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-purple-400">
                  {dataSources.reduce((total, s) => total + s.recordsCollected, 0).toLocaleString()}
                </div>
                <div className="text-sm text-slate-400">今日采集记录</div>
              </div>
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">📊</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-all duration-300">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-orange-400">
                  {(qualityMetrics.reduce((sum, m) => sum + m.overall, 0) / qualityMetrics.length).toFixed(1)}%
                </div>
                <div className="text-sm text-slate-400">平均数据质量</div>
              </div>
              <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">✅</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* 主要功能标签页 */}
      <Card className="bg-slate-800/50 border-slate-700">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="p-6">
          <TabsList className="grid w-full grid-cols-4">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="flex items-center space-x-2">
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="sources">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-200">数据源管理</h3>
                <Button variant="electric">
                  添加数据源
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {dataSources.map((source) => (
                  <Card key={source.id} className="bg-slate-700/50 border-slate-600">
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="text-2xl">
                            {getTypeIcon(source.type)}
                          </div>
                          <div>
                            <h4 className="text-lg font-medium text-slate-200">
                              {source.name}
                            </h4>
                            <p className="text-slate-400 text-sm">
                              {source.url}
                            </p>
                          </div>
                        </div>
                        <Badge variant={getStatusColor(source.status)}>
                          {getStatusText(source.status)}
                        </Badge>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-sm">更新频率:</span>
                          <span className="text-slate-300 text-sm">{source.updateFrequency}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-sm">最后更新:</span>
                          <span className="text-slate-300 text-sm">
                            {new Date(source.lastUpdate).toLocaleString('zh-CN')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-sm">数据质量:</span>
                          <span className={`text-sm font-semibold ${getQualityColor(source.dataQuality)}`}>
                            {source.dataQuality.toFixed(1)}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-sm">采集记录:</span>
                          <span className="text-slate-300 text-sm">
                            {source.recordsCollected.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex space-x-2">
                        <Button variant="power" className="flex-1">
                          测试连接
                        </Button>
                        <Button variant="default" className="px-4">
                          配置
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="tasks">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-200">采集任务管理</h3>
                <Button variant="electric">
                  新建任务
                </Button>
              </div>

              <div className="space-y-4">
                {collectionTasks.map((task) => (
                  <Card key={task.id} className="bg-slate-700/50 border-slate-600">
                    <div className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="text-lg font-medium text-slate-200">
                              {task.name}
                            </h4>
                            <Badge variant={getStatusColor(task.status)}>
                              {getStatusText(task.status)}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-slate-400">调度:</span>
                              <div className="text-slate-300">{task.schedule}</div>
                            </div>
                            <div>
                              <span className="text-slate-400">最后运行:</span>
                              <div className="text-slate-300">
                                {new Date(task.lastRun).toLocaleString('zh-CN')}
                              </div>
                            </div>
                            <div>
                              <span className="text-slate-400">下次运行:</span>
                              <div className="text-slate-300">
                                {new Date(task.nextRun).toLocaleString('zh-CN')}
                              </div>
                            </div>
                            <div>
                              <span className="text-slate-400">成功率:</span>
                              <div className={`font-semibold ${getQualityColor(task.successRate)}`}>
                                {task.successRate.toFixed(1)}%
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex space-x-2 ml-4">
                          {task.status === 'running' ? (
                            <Button
                              onClick={() => handleStopTask(task.id)}
                              disabled={loading}
                              variant="danger"
                              className="px-4"
                            >
                              停止
                            </Button>
                          ) : (
                            <Button
                              onClick={() => handleStartTask(task.id)}
                              disabled={loading}
                              variant="power"
                              className="px-4"
                            >
                              启动
                            </Button>
                          )}
                          <Button variant="default" className="px-4">
                            编辑
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="quality">
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-slate-200">数据质量监控</h3>
              
              <div className="space-y-4">
                {qualityMetrics.map((metric, _index) => (
                  <Card key={_index} className="bg-slate-700/50 border-slate-600">
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-medium text-slate-200">
                          {metric.source}
                        </h4>
                        <div className="text-right">
                          <div className={`text-2xl font-bold ${getQualityColor(metric.overall)}`}>
                            {metric.overall.toFixed(1)}%
                          </div>
                          <div className="text-slate-400 text-sm">综合质量</div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className={`text-xl font-semibold ${getQualityColor(metric.completeness)}`}>
                            {metric.completeness.toFixed(1)}%
                          </div>
                          <div className="text-slate-400 text-sm">完整性</div>
                        </div>
                        <div className="text-center">
                          <div className={`text-xl font-semibold ${getQualityColor(metric.accuracy)}`}>
                            {metric.accuracy.toFixed(1)}%
                          </div>
                          <div className="text-slate-400 text-sm">准确性</div>
                        </div>
                        <div className="text-center">
                          <div className={`text-xl font-semibold ${getQualityColor(metric.timeliness)}`}>
                            {metric.timeliness.toFixed(1)}%
                          </div>
                          <div className="text-slate-400 text-sm">及时性</div>
                        </div>
                        <div className="text-center">
                          <div className={`text-xl font-semibold ${getQualityColor(metric.consistency)}`}>
                            {metric.consistency.toFixed(1)}%
                          </div>
                          <div className="text-slate-400 text-sm">一致性</div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="monitoring">
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-slate-200">实时监控</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-slate-700/50 border-slate-600">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-slate-200 mb-4">数据采集速率</h4>
                    <div className="h-64 flex items-center justify-center text-slate-400">
                      <div className="text-center">
                        <div className="text-4xl mb-2">📈</div>
                        <p>实时采集速率监控</p>
                        <p className="text-sm mt-1">显示各数据源的采集频率</p>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card className="bg-slate-700/50 border-slate-600">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-slate-200 mb-4">系统健康状态</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300">CPU使用率</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-slate-600 rounded-full h-2">
                            <div className="bg-green-400 h-2 rounded-full" style={{ width: '35%' }}></div>
                          </div>
                          <span className="text-green-400 text-sm">35%</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300">内存使用率</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-slate-600 rounded-full h-2">
                            <div className="bg-yellow-400 h-2 rounded-full" style={{ width: '68%' }}></div>
                          </div>
                          <span className="text-yellow-400 text-sm">68%</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300">网络延迟</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-slate-600 rounded-full h-2">
                            <div className="bg-green-400 h-2 rounded-full" style={{ width: '15%' }}></div>
                          </div>
                          <span className="text-green-400 text-sm">45ms</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300">存储使用率</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-slate-600 rounded-full h-2">
                            <div className="bg-blue-400 h-2 rounded-full" style={{ width: '42%' }}></div>
                          </div>
                          <span className="text-blue-400 text-sm">42%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  )
}

export default MarketDataCollection
