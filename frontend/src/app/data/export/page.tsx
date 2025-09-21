'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomTabs } from '@/components/ui/custom-tabs'
import { 
  Download, 
  Database,
  FileText,
  Settings,
  Clock,
  CheckCircle,
  XCircle,
  Play,
  Pause
} from 'lucide-react'

interface ExportTask {
  id: string
  name: string
  dataType: string
  format: 'excel' | 'csv' | 'json' | 'pdf'
  status: 'pending' | 'running' | 'completed' | 'failed'
  progress: number
  createdAt: string
  completedAt?: string
  fileSize?: number
  downloadUrl?: string
  parameters: {
    startDate: string
    endDate: string
    filters: Record<string, unknown>
  }
}

interface ExportTemplate {
  id: string
  name: string
  description: string
  dataType: string
  fields: string[]
  defaultFormat: string
  isCustom: boolean
}

export default function DataExportPage() {
  const [tasks, setTasks] = useState<ExportTask[]>([])
  const [templates, setTemplates] = useState<ExportTemplate[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('export')
  const [exportConfig, setExportConfig] = useState<{
    dataType: string
    format: 'excel' | 'csv' | 'json' | 'pdf'
    startDate: string
    endDate: string
    templateId: string
    customFields: string[]
    filters: Record<string, unknown>
  }>({
    dataType: 'trading_records',
    format: 'excel',
    startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    templateId: '',
    customFields: [],
    filters: {}
  })

  // 获取导出任务列表
  const fetchTasks = async () => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/data/export-tasks'))
      const data = await response.json()
      
      if (data.success) {
        setTasks(data.data.tasks)
      }
    } catch (error) {
      console.error('获取导出任务失败:', error)
    }
  }

  // 获取导出模板
  const fetchTemplates = async () => {
    try {
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/data/export-templates'))
      const data = await response.json()
      
      if (data.success) {
        setTemplates(data.data.templates)
      }
    } catch (error) {
      console.error('获取导出模板失败:', error)
    }
  }

  // 创建导出任务
  const createExportTask = async () => {
    try {
      setLoading(true)
      const response = await fetch((await import('@/utils/api-helper')).getFullApiUrl('/api/data/create-export'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(exportConfig)
      })
      
      const data = await response.json()
      if (data.success) {
        await fetchTasks()
        // 重置配置
        setExportConfig(prev => ({
          ...prev,
          templateId: '',
          customFields: [],
          filters: {}
        }))
      }
    } catch (error) {
      console.error('创建导出任务失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 下载文件
  const downloadFile = async (task: ExportTask) => {
    if (!task.downloadUrl) return
    
    try {
      const response = await fetch(task.downloadUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${task.name}.${task.format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('下载失败:', error)
    }
  }

  // 取消任务
  const cancelTask = async (taskId: string) => {
    try {
      await fetch((await import('@/utils/api-helper')).getFullApiUrl(`/api/data/export-tasks/${taskId}/cancel`), {
        method: 'POST'
      })
      await fetchTasks()
    } catch (error) {
      console.error('取消任务失败:', error)
    }
  }

  useEffect(() => {
    fetchTasks()
    fetchTemplates()
    
    // 定时刷新任务状态
    const interval = setInterval(fetchTasks, 5000)
    return () => clearInterval(interval)
  }, [])

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: '等待中', variant: 'secondary' as const, icon: Clock },
      running: { label: '执行中', variant: 'warning' as const, icon: Play },
      completed: { label: '已完成', variant: 'success' as const, icon: CheckCircle },
      failed: { label: '失败', variant: 'destructive' as const, icon: XCircle }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending
    const IconComponent = config.icon
    
    return (
      <div className="flex items-center space-x-1">
        <IconComponent className="w-4 h-4" />
        <Badge variant={config.variant}>{config.label}</Badge>
      </div>
    )
  }

  const getDataTypeLabel = (dataType: string) => {
    const typeLabels = {
      trading_records: '交易记录',
      settlement_data: '结算数据',
      unit_data: '机组数据',
      market_data: '市场数据',
      prediction_data: '预测数据',
      financial_data: '财务数据',
      risk_data: '风险数据',
      system_logs: '系统日志'
    }
    return typeLabels[dataType as keyof typeof typeLabels] || dataType
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const tabs = [
    { id: 'export', label: '数据导出', icon: Download },
    { id: 'tasks', label: '导出任务', icon: Clock },
    { id: 'templates', label: '导出模板', icon: FileText }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 顶部工具条占位（无操作时可省略） */}

          {/* 导出统计 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">总任务数</p>
                  <p className="text-2xl font-bold text-foreground">{tasks.length}</p>
                </div>
                <Database className="w-8 h-8 text-blue-400" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">执行中</p>
                  <p className="text-2xl font-bold text-foreground">
                    {tasks.filter(t => t.status === 'running').length}
                  </p>
                </div>
                <Play className="w-8 h-8 text-yellow-400" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">已完成</p>
                  <p className="text-2xl font-bold text-foreground">
                    {tasks.filter(t => t.status === 'completed').length}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">失败任务</p>
                  <p className="text-2xl font-bold text-foreground">
                    {tasks.filter(t => t.status === 'failed').length}
                  </p>
                </div>
                <XCircle className="w-8 h-8 text-red-400" />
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
              {activeTab === 'export' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h3 className="text-lg font-semibold text-foreground mb-4">导出配置</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">数据类型</label>
                          <select
                            value={exportConfig.dataType}
                            onChange={(e) => setExportConfig(prev => ({ ...prev, dataType: e.target.value }))}
                            className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                          >
                            <option value="trading_records">交易记录</option>
                            <option value="settlement_data">结算数据</option>
                            <option value="unit_data">机组数据</option>
                            <option value="market_data">市场数据</option>
                            <option value="prediction_data">预测数据</option>
                            <option value="financial_data">财务数据</option>
                            <option value="risk_data">风险数据</option>
                            <option value="system_logs">系统日志</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">导出格式</label>
                          <div className="grid grid-cols-2 gap-2">
                            {['excel', 'csv', 'json', 'pdf'].map((format) => (
                              <button
                                key={format}
                                onClick={() => setExportConfig(prev => ({ ...prev, format: format as 'excel' | 'csv' | 'json' | 'pdf' }))}
                                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                                  exportConfig.format === format
                                    ? 'bg-electric-blue text-background'
                                    : 'bg-background-tertiary text-foreground-muted hover:bg-background-hover'
                                }`}
                              >
                                {format.toUpperCase()}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-foreground-muted mb-2">开始日期</label>
                            <Input
                              type="date"
                              value={exportConfig.startDate}
                              onChange={(e) => setExportConfig(prev => ({ ...prev, startDate: e.target.value }))}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground-muted mb-2">结束日期</label>
                            <Input
                              type="date"
                              value={exportConfig.endDate}
                              onChange={(e) => setExportConfig(prev => ({ ...prev, endDate: e.target.value }))}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-foreground-muted mb-2">导出模板</label>
                          <select
                            value={exportConfig.templateId}
                            onChange={(e) => setExportConfig(prev => ({ ...prev, templateId: e.target.value }))}
                            className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                          >
                            <option value="">选择模板（可选）</option>
                            {templates
                              .filter(t => t.dataType === exportConfig.dataType)
                              .map((template) => (
                                <option key={template.id} value={template.id}>
                                  {template.name}
                                </option>
                              ))}
                          </select>
                        </div>

                        <Button
                          variant="default"
                          onClick={createExportTask}
                          disabled={loading}
                          className="w-full"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          {loading ? '创建中...' : '创建导出任务'}
                        </Button>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h3 className="text-lg font-semibold text-foreground mb-4">快速导出</h3>
                      <div className="space-y-3">
                        <Button
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => {
                            setExportConfig(prev => ({
                              ...prev,
                              dataType: 'trading_records',
                              format: 'excel',
                              startDate: new Date(new Date().setDate(new Date().getDate() - 7)).toISOString().split('T')[0]
                            }))
                            createExportTask()
                          }}
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          近7天交易记录 (Excel)
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => {
                            setExportConfig(prev => ({
                              ...prev,
                              dataType: 'settlement_data',
                              format: 'pdf',
                              startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0]
                            }))
                            createExportTask()
                          }}
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          上月结算报告 (PDF)
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => {
                            setExportConfig(prev => ({
                              ...prev,
                              dataType: 'unit_data',
                              format: 'csv',
                              startDate: new Date().toISOString().split('T')[0],
                              endDate: new Date().toISOString().split('T')[0]
                            }))
                            createExportTask()
                          }}
                        >
                          <Database className="w-4 h-4 mr-2" />
                          当前机组数据 (CSV)
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => {
                            setExportConfig(prev => ({
                              ...prev,
                              dataType: 'financial_data',
                              format: 'excel',
                              startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]
                            }))
                            createExportTask()
                          }}
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          年度财务数据 (Excel)
                        </Button>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'tasks' && (
                <div className="space-y-6">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-background-tertiary">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            任务名称
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            数据类型
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            格式
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            进度
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            状态
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            文件大小
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            创建时间
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                            操作
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {tasks.map((task) => (
                          <tr key={task.id} className="hover:bg-background-tertiary">
                            <td className="px-6 py-4 text-sm font-medium text-foreground">
                              {task.name}
                            </td>
                            <td className="px-6 py-4 text-sm text-foreground-muted">
                              {getDataTypeLabel(task.dataType)}
                            </td>
                            <td className="px-6 py-4">
                              <Badge variant="default">{task.format.toUpperCase()}</Badge>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-2">
                                <div className="w-16 bg-background-tertiary rounded-full h-2">
                                  <div 
                                    className="bg-electric-blue h-2 rounded-full transition-all" 
                                    style={{ width: `${task.progress}%` }}
                                  ></div>
                                </div>
                                <span className="text-sm text-foreground-muted">{task.progress}%</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {getStatusBadge(task.status)}
                            </td>
                            <td className="px-6 py-4 text-sm text-foreground-muted">
                              {task.fileSize ? formatFileSize(task.fileSize) : '-'}
                            </td>
                            <td className="px-6 py-4 text-sm text-foreground-muted">
                              {new Date(task.createdAt).toLocaleString()}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex space-x-2">
                                {task.status === 'completed' && task.downloadUrl && (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => downloadFile(task)}
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                )}
                                {(task.status === 'pending' || task.status === 'running') && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => cancelTask(task.id)}
                                  >
                                    <Pause className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'templates' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-foreground">导出模板</h3>
                    <Button variant="default" size="sm">
                      <Settings className="w-4 h-4 mr-2" />
                      创建模板
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {templates.map((template) => (
                      <Card key={template.id} className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-semibold text-foreground">{template.name}</h4>
                          <Badge variant={template.isCustom ? 'default' : 'secondary'}>
                            {template.isCustom ? '自定义' : '系统'}
                          </Badge>
                        </div>
                        
                        <p className="text-foreground-muted text-sm mb-4">{template.description}</p>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">数据类型</span>
                            <span className="text-foreground">{getDataTypeLabel(template.dataType)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">默认格式</span>
                            <Badge variant="default">{template.defaultFormat.toUpperCase()}</Badge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-foreground-muted">字段数量</span>
                            <span className="text-foreground">{template.fields.length} 个</span>
                          </div>
                        </div>

                        <div className="flex space-x-2 mt-4">
                          <Button variant="outline" size="sm" className="flex-1">
                            编辑
                          </Button>
                          <Button
                            variant="default"
                            size="sm"
                            className="flex-1"
                            onClick={() => setExportConfig(prev => ({ 
                              ...prev, 
                              dataType: template.dataType,
                              templateId: template.id,
                              format: template.defaultFormat as 'excel' | 'csv' | 'json' | 'pdf'
                            }))}
                          >
                            使用
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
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
