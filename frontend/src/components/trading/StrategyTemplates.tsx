'use client'

import { useState } from 'react'
// useEffect unused import
import { WritePermission } from '@/components/auth/PermissionGate'

interface BiddingTemplate {
  id: string
  name: string
  description: string
  strategy: 'fixed' | 'dynamic' | 'market_based' | 'cost_plus'
  basePrice: number
  adjustmentFactor: number
  minPrice: number
  maxPrice: number
  timeSlots: Array<{
    startTime: string
    endTime: string
    priceMultiplier: number
  }>
  conditions: Array<{
    parameter: string
    operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte'
    value: number
    adjustment: number
  }>
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy: string
}

const mockTemplates: BiddingTemplate[] = [
  {
    id: '1',
    name: '基础报价策略',
    description: '适用于常规交易时段的基础报价策略',
    strategy: 'fixed',
    basePrice: 800,
    adjustmentFactor: 1.0,
    minPrice: 600,
    maxPrice: 1200,
    timeSlots: [
      { startTime: '08:00', endTime: '12:00', priceMultiplier: 1.1 },
      { startTime: '18:00', endTime: '22:00', priceMultiplier: 1.2 }
    ],
    conditions: [
      { parameter: '负荷率', operator: 'gt', value: 80, adjustment: 50 },
      { parameter: '天气温度', operator: 'gt', value: 35, adjustment: 30 }
    ],
    isActive: true,
    createdAt: '2025-01-20 10:00:00',
    updatedAt: '2025-01-22 14:30:00',
    createdBy: 'admin'
  },
  {
    id: '2',
    name: '动态调价策略',
    description: '根据市场实时情况动态调整价格',
    strategy: 'dynamic',
    basePrice: 750,
    adjustmentFactor: 1.2,
    minPrice: 500,
    maxPrice: 1500,
    timeSlots: [],
    conditions: [
      { parameter: '市场价格', operator: 'gt', value: 900, adjustment: 100 },
      { parameter: '供需比', operator: 'lt', value: 0.8, adjustment: 80 }
    ],
    isActive: true,
    createdAt: '2025-01-21 09:15:00',
    updatedAt: '2025-01-22 11:20:00',
    createdBy: 'trader1'
  },
  {
    id: '3',
    name: '市场跟随策略',
    description: '跟随市场平均价格进行报价',
    strategy: 'market_based',
    basePrice: 0, // 基于市场价格
    adjustmentFactor: 0.95,
    minPrice: 400,
    maxPrice: 2000,
    timeSlots: [],
    conditions: [
      { parameter: '市场波动率', operator: 'gt', value: 0.1, adjustment: -20 }
    ],
    isActive: false,
    createdAt: '2025-01-19 15:30:00',
    updatedAt: '2025-01-21 16:45:00',
    createdBy: 'trader2'
  }
]

const StrategyTemplates = () => {
  const [templates, setTemplates] = useState<BiddingTemplate[]>(mockTemplates)
  const [searchTerm, setSearchTerm] = useState('')
  const [strategyFilter, setStrategyFilter] = useState<string>('all')
  const [_selectedTemplate, _setSelectedTemplate] = useState<BiddingTemplate | null>(null)
  const [_isModalOpen, _setIsModalOpen] = useState(false)

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStrategy = strategyFilter === 'all' || template.strategy === strategyFilter
    return matchesSearch && matchesStrategy
  })

  const getStrategyDisplayName = (strategy: string) => {
    switch (strategy) {
      case 'fixed': return '固定价格'
      case 'dynamic': return '动态调价'
      case 'market_based': return '市场跟随'
      case 'cost_plus': return '成本加成'
      default: return strategy
    }
  }

  const getStrategyColor = (strategy: string) => {
    switch (strategy) {
      case 'fixed': return 'bg-electric-blue/15 text-electric-blue'
      case 'dynamic': return 'bg-status-success/15 text-status-success'
      case 'market_based': return 'bg-electric-purple/15 text-electric-purple'
      case 'cost_plus': return 'bg-electric-orange/15 text-electric-orange'
      default: return 'bg-background-tertiary text-foreground-muted'
    }
  }

  const handleCreateTemplate = () => {
    // TODO: 实现创建模板功能
    console.log('Create template')
  }

  const handleEditTemplate = (template: BiddingTemplate) => {
    _setSelectedTemplate(template)
    _setIsModalOpen(true)
  }

  const handleCopyTemplate = (template: BiddingTemplate) => {
    const newTemplate: BiddingTemplate = {
      ...template,
      id: Date.now().toString(),
      name: `${template.name} (副本)`,
      createdAt: new Date().toLocaleString('zh-CN'),
      updatedAt: new Date().toLocaleString('zh-CN'),
      createdBy: 'current_user'
    }
    setTemplates([...templates, newTemplate])
  }

  const handleDeleteTemplate = (templateId: string) => {
    if (confirm('确定要删除这个模板吗？')) {
      setTemplates(templates.filter(t => t.id !== templateId))
    }
  }

  const handleToggleActive = (templateId: string) => {
    setTemplates(templates.map(t => 
      t.id === templateId ? { ...t, isActive: !t.isActive } : t
    ))
  }

  const handleApplyTemplate = (template: BiddingTemplate) => {
    // TODO: 实现应用模板到当前报价的功能
    console.log('Apply template:', template)
    alert(`已应用策略模板: ${template.name}`)
  }

  return (
    <div className="space-y-6">
      {/* 搜索和筛选 */}
      <div className="card-electric rounded-lg p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="搜索策略名称或描述..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-base"
            />
          </div>
          <div>
            <select
              value={strategyFilter}
              onChange={(e) => setStrategyFilter(e.target.value)}
              className="select-base"
            >
              <option value="all">所有策略</option>
              <option value="fixed">固定价格</option>
              <option value="dynamic">动态调价</option>
              <option value="market_based">市场跟随</option>
              <option value="cost_plus">成本加成</option>
            </select>
          </div>
          <WritePermission>
            <button
              onClick={handleCreateTemplate}
              type="button"
              className="btn-electric button-md rounded-md"
            >
              新建策略
            </button>
          </WritePermission>
        </div>
      </div>

      {/* 策略模板列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.map((template) => (
          <div key={template.id} className="card-electric rounded-lg transition-shadow">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {template.name}
                  </h3>
                  <p className="text-sm text-foreground-secondary mb-3">
                    {template.description}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStrategyColor(template.strategy)}`}>
                    {getStrategyDisplayName(template.strategy)}
                  </span>
                  <div className={`w-3 h-3 rounded-full ${template.isActive ? 'bg-status-success' : 'bg-background-tertiary'}`}></div>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-foreground-muted">基础价格:</span>
                  <span className="font-medium">
                    {template.strategy === 'market_based' ? '市场价格' : `¥${template.basePrice}/MWh`}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground-muted">价格区间:</span>
                  <span className="font-medium">¥{template.minPrice} - ¥{template.maxPrice}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground-muted">调整系数:</span>
                  <span className="font-medium">{template.adjustmentFactor}x</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground-muted">时段规则:</span>
                  <span className="font-medium">{template.timeSlots.length} 个</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground-muted">条件规则:</span>
                  <span className="font-medium">{template.conditions.length} 个</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="text-xs text-foreground-muted">
                  更新于 {template.updatedAt}
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 space-x-2">
                <button
                  onClick={() => handleApplyTemplate(template)}
                  disabled={!template.isActive}
                  className={`flex-1 text-sm font-medium rounded-md button-md ${
                    template.isActive
                      ? 'btn-electric'
                      : 'bg-background-tertiary text-foreground-muted cursor-not-allowed'
                  }`}
                >
                  应用策略
                </button>
                <WritePermission>
                  <div className="flex space-x-1">
                    <button
                      onClick={() => handleEditTemplate(template)}
                      className="p-2 text-foreground-muted hover:text-foreground"
                      title="编辑"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleCopyTemplate(template)}
                      className="p-2 text-foreground-muted hover:text-foreground"
                      title="复制"
                    >
                      📋
                    </button>
                    <button
                      onClick={() => handleToggleActive(template.id)}
                      className="p-2 text-foreground-muted hover:text-foreground"
                      title={template.isActive ? '停用' : '启用'}
                    >
                      {template.isActive ? '⏸️' : '▶️'}
                    </button>
                    <button
                      onClick={() => handleDeleteTemplate(template.id)}
                      className="p-2 text-foreground-muted hover:text-status-error"
                      title="删除"
                    >
                      🗑️
                    </button>
                  </div>
                </WritePermission>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="text-center py-spacing-xl">
          <div className="text-foreground-muted text-lg mb-spacing-sm">暂无策略模板</div>
          <p className="text-foreground-muted mb-spacing-md">创建您的第一个报价策略模板</p>
          <WritePermission>
            <button
              onClick={handleCreateTemplate}
              className="btn-electric button-md rounded-md"
            >
              新建策略
            </button>
          </WritePermission>
        </div>
      )}

      {/* 统计信息 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="text-2xl font-bold text-foreground">{templates.length}</div>
          <div className="text-sm text-foreground-muted">总策略数</div>
        </div>
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="text-2xl font-bold text-status-success">
            {templates.filter(t => t.isActive).length}
          </div>
          <div className="text-sm text-foreground-muted">活跃策略</div>
        </div>
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="text-2xl font-bold text-electric-blue">
            {templates.filter(t => t.strategy === 'dynamic').length}
          </div>
          <div className="text-sm text-foreground-muted">动态策略</div>
        </div>
        <div className="bg-background-card border border-border rounded-lg p-spacing-lg shadow-card">
          <div className="text-2xl font-bold text-electric-purple">
            ¥{Math.round(templates.filter(t => t.basePrice > 0).reduce((sum, t) => sum + t.basePrice, 0) / templates.filter(t => t.basePrice > 0).length || 0)}
          </div>
          <div className="text-sm text-foreground-muted">平均基价</div>
        </div>
      </div>
    </div>
  )
}

export default StrategyTemplates
