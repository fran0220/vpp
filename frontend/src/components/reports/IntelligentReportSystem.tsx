'use client'

import { useState, useEffect } from 'react'
// 移除shadcn/ui组件导入，使用标准CSS类和共享组件
// Charts will be added when needed

interface ReportTemplate {
  id: string
  name: string
  description: string
  type: 'operational' | 'financial' | 'compliance' | 'risk'
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly'
  lastGenerated?: string
  status: 'active' | 'draft' | 'archived'
}

interface ReportData {
  id: string
  title: string
  type: string
  generatedAt: string
  size: string
  format: 'PDF' | 'Excel' | 'Word'
  status: 'completed' | 'generating' | 'failed'
}

const IntelligentReportSystem = () => {
  const [activeTab, setActiveTab] = useState('templates')
  const [reportTemplates, setReportTemplates] = useState<ReportTemplate[]>([])
  const [generatedReports, setGeneratedReports] = useState<ReportData[]>([])
  const [loading, setLoading] = useState(false)

  // 模拟报表模板数据
  const generateMockTemplates = (): ReportTemplate[] => {
    return [
      {
        id: 'op-daily',
        name: '日度运营报告',
        description: '包含当日交易概况、收益分析、风险评估等关键运营指标',
        type: 'operational',
        frequency: 'daily',
        lastGenerated: '2025-06-22 08:00:00',
        status: 'active'
      },
      {
        id: 'fin-monthly',
        name: '月度财务报告',
        description: '月度收益汇总、成本分析、利润率分析、现金流报告',
        type: 'financial',
        frequency: 'monthly',
        lastGenerated: '2025-06-01 09:00:00',
        status: 'active'
      },
      {
        id: 'comp-quarterly',
        name: '季度合规报告',
        description: 'RPD合规性检查、监管要求达成情况、合规风险评估',
        type: 'compliance',
        frequency: 'quarterly',
        lastGenerated: '2025-04-01 10:00:00',
        status: 'active'
      },
      {
        id: 'risk-weekly',
        name: '周度风险报告',
        description: 'VaR分析、压力测试结果、风险敞口监控、预警事件汇总',
        type: 'risk',
        frequency: 'weekly',
        lastGenerated: '2025-06-17 07:00:00',
        status: 'active'
      }
    ]
  }

  // 模拟已生成报告数据
  const generateMockReports = (): ReportData[] => {
    return [
      {
        id: 'rpt-001',
        title: '2025年6月22日运营报告',
        type: '运营报告',
        generatedAt: '2025-06-22 08:15:32',
        size: '2.3 MB',
        format: 'PDF',
        status: 'completed'
      },
      {
        id: 'rpt-002',
        title: '2025年6月风险分析报告',
        type: '风险报告',
        generatedAt: '2025-06-22 07:45:18',
        size: '1.8 MB',
        format: 'Excel',
        status: 'completed'
      },
      {
        id: 'rpt-003',
        title: '2025年Q2合规性报告',
        type: '合规报告',
        generatedAt: '2025-06-22 06:30:00',
        size: '3.1 MB',
        format: 'Word',
        status: 'generating'
      },
      {
        id: 'rpt-004',
        title: '2025年6月财务汇总',
        type: '财务报告',
        generatedAt: '2025-06-21 23:59:45',
        size: '4.2 MB',
        format: 'PDF',
        status: 'completed'
      }
    ]
  }

  useEffect(() => {
    setReportTemplates(generateMockTemplates())
    setGeneratedReports(generateMockReports())
  }, [])

  const handleGenerateReport = async (templateId: string) => {
    setLoading(true)
    
    // 模拟报告生成
    setTimeout(() => {
      const template = reportTemplates.find(t => t.id === templateId)
      if (template) {
        const newReport: ReportData = {
          id: `rpt-${Date.now()}`,
          title: `${new Date().toLocaleDateString('zh-CN')} ${template.name}`,
          type: template.name,
          generatedAt: new Date().toLocaleString('zh-CN'),
          size: `${(Math.random() * 3 + 1).toFixed(1)} MB`,
          format: 'PDF',
          status: 'completed'
        }
        
        setGeneratedReports(prev => [newReport, ...prev])
        
        // 更新模板的最后生成时间
        setReportTemplates(prev => 
          prev.map(t => 
            t.id === templateId 
              ? { ...t, lastGenerated: new Date().toLocaleString('zh-CN') }
              : t
          )
        )
      }
      setLoading(false)
    }, 2000)
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'operational': return 'bg-electric-blue/20 text-electric-blue'
      case 'financial': return 'bg-electric-green/20 text-electric-green'
      case 'compliance': return 'bg-electric-purple/20 text-electric-purple'
      case 'risk': return 'bg-electric-red/20 text-electric-red'
      default: return 'bg-electric-gray/20 text-electric-gray'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'success'
      case 'generating': return 'warning'
      case 'failed': return 'destructive'
      case 'active': return 'success'
      case 'draft': return 'warning'
      case 'archived': return 'default'
      default: return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed': return '已完成'
      case 'generating': return '生成中'
      case 'failed': return '失败'
      case 'active': return '活跃'
      case 'draft': return '草稿'
      case 'archived': return '已归档'
      default: return status
    }
  }

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'PDF': return '📄'
      case 'Excel': return '📊'
      case 'Word': return '📝'
      default: return '📋'
    }
  }

  const tabs = [
    { id: 'templates', label: '报表模板', icon: '📋' },
    { id: 'generated', label: '已生成报告', icon: '📊' },
    { id: 'analytics', label: '报表分析', icon: '📈' },
    { id: 'settings', label: '系统设置', icon: '⚙️' }
  ]

  return (
    <div className="space-y-6">
      {/* 报表概览统计 */}
      <div className="card-grid card-grid-4 fade-in-up">
        <div className="card-electric interactive-hover">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-electric-cyan">
                  {reportTemplates.filter(t => t.status === 'active').length}
                </div>
                <div className="text-sm text-electric-gray">活跃模板</div>
              </div>
              <div className="w-12 h-12 bg-electric-cyan/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">📋</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card-electric interactive-hover">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-electric-green">
                  {generatedReports.filter(r => r.status === 'completed').length}
                </div>
                <div className="text-sm text-electric-gray">已完成报告</div>
              </div>
              <div className="w-12 h-12 bg-electric-green/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">✅</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card-electric interactive-hover">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-electric-yellow">
                  {generatedReports.filter(r => r.status === 'generating').length}
                </div>
                <div className="text-sm text-electric-gray">生成中</div>
              </div>
              <div className="w-12 h-12 bg-electric-yellow/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">⏳</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card-electric interactive-hover">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-electric-purple">
                  {generatedReports.reduce((total, r) => total + parseFloat(r.size), 0).toFixed(1)}
                </div>
                <div className="text-sm text-electric-gray">总存储 (MB)</div>
              </div>
              <div className="w-12 h-12 bg-electric-purple/20 rounded-lg flex items-center justify-center">
                <span className="text-2xl">💾</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 主要功能标签页 */}
      <div className="card-electric fade-in-up" style={{animationDelay: '0.1s'}}>
        <div className="p-6">
          <div className="grid w-full grid-cols-4 gap-1 p-1 bg-background-tertiary border border-electric-blue/30 rounded-lg mb-6">
            {tabs.map((tab) => (
              <button 
                key={tab.id} 
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center space-x-2 px-4 py-3 rounded-md transition-all duration-300 ${
                  activeTab === tab.id 
                    ? 'bg-electric-cyan/20 text-electric-cyan border border-electric-cyan/30' 
                    : 'text-foreground-secondary hover:text-electric-blue hover:bg-electric-blue/10'
                }`}
              >
                <span>{tab.icon}</span>
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab === 'templates' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-electric-blue">报表模板管理</h3>
                <button className="btn-electric">
                  新建模板
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {reportTemplates.map((template) => (
                  <div key={template.id} className="card-electric interactive-hover">
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h4 className="text-lg font-medium text-electric-blue mb-2">
                            {template.name}
                          </h4>
                          <p className="text-electric-gray text-sm mb-3">
                            {template.description}
                          </p>
                        </div>
                        <span className={`badge-${getStatusColor(template.status)}`}>
                          {getStatusText(template.status)}
                        </span>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between">
                          <span className="text-electric-gray text-sm">类型:</span>
                          <span className={`px-2 py-1 rounded text-xs ${getTypeColor(template.type)}`}>
                            {template.type}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-electric-gray text-sm">频率:</span>
                          <span className="text-electric-blue text-sm">{template.frequency}</span>
                        </div>
                        {template.lastGenerated && (
                          <div className="flex items-center justify-between">
                            <span className="text-electric-gray text-sm">最后生成:</span>
                            <span className="text-electric-blue text-sm">
                              {new Date(template.lastGenerated).toLocaleString('zh-CN')}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleGenerateReport(template.id)}
                          disabled={loading}
                          className="btn-electric flex-1"
                        >
                          {loading ? '生成中...' : '立即生成'}
                        </button>
                        <button className="btn-outline px-4">
                          编辑
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'generated' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-electric-blue">已生成报告</h3>
                <div className="flex space-x-2">
                  <button className="btn-electric btn-electric-gray">筛选</button>
                  <button className="btn-electric btn-electric-blue">批量下载</button>
                </div>
              </div>

              <div className="space-y-4">
                {generatedReports.map((report) => (
                  <div key={report.id} className="card-electric interactive-hover">
                    <div className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="text-2xl">
                            {getFormatIcon(report.format)}
                          </div>
                          <div>
                            <h4 className="text-lg font-medium text-electric-blue">
                              {report.title}
                            </h4>
                            <div className="flex items-center space-x-4 mt-1">
                              <span className="text-electric-gray text-sm">
                                {report.type}
                              </span>
                              <span className="text-electric-gray text-sm">
                                {report.size}
                              </span>
                              <span className="text-electric-gray text-sm">
                                {report.generatedAt}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <span className={getStatusColor(report.status)}>
                            {getStatusText(report.status)}
                          </span>
                          {report.status === 'completed' && (
                            <div className="flex space-x-2">
                              <button className="btn-electric btn-electric-gray px-4">
                                预览
                              </button>
                              <button className="btn-electric btn-electric-blue px-4">
                                下载
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-electric-blue">报表分析</h3>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card-electric">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-electric-blue mb-4">报表生成趋势</h4>
                    <div className="h-64 flex items-center justify-center text-electric-gray">
                      <div className="text-center">
                        <div className="text-4xl mb-2">📈</div>
                        <p>报表生成趋势图表</p>
                        <p className="text-sm mt-1">显示过去30天的报表生成情况</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card-electric">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-electric-blue mb-4">报表类型分布</h4>
                    <div className="h-64 flex items-center justify-center text-electric-gray">
                      <div className="text-center">
                        <div className="text-4xl mb-2">🥧</div>
                        <p>报表类型分布图</p>
                        <p className="text-sm mt-1">各类型报表的生成比例</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-electric-blue">系统设置</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card-electric">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-electric-blue mb-4">自动生成设置</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-electric-blue">启用自动生成</span>
                        <input type="checkbox" className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-electric-blue">生成时间</span>
                        <select className="bg-electric-dark/10 border border-electric-blue/30 text-electric-blue rounded px-3 py-1">
                          <option>每日 08:00</option>
                          <option>每日 09:00</option>
                          <option>每日 10:00</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-electric-blue">保留天数</span>
                        <input
                          type="number"
                          defaultValue={90}
                          className="bg-electric-dark/10 border border-electric-blue/30 text-electric-blue rounded px-3 py-1 w-20"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card-electric">
                  <div className="p-6">
                    <h4 className="text-lg font-medium text-electric-blue mb-4">通知设置</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-electric-blue">生成完成通知</span>
                        <input type="checkbox" className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-electric-blue">失败通知</span>
                        <input type="checkbox" className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-electric-blue">邮件通知</span>
                        <input type="checkbox" className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default IntelligentReportSystem
