'use client'

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomTabs } from '@/components/ui/custom-tabs'

import { 
  Settings, 
  Search, 
  Filter, 
  Download, 
  Edit, 
  Eye,
  Plus,
  Zap,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { getApiBaseUrl } from '@/lib/api'

interface PowerUnit {
  id: string
  name: string
  code: string
  type: 'thermal' | 'gas' | 'hydro' | 'wind' | 'solar' | 'nuclear' | 'storage' | 'load'
  capacity: number
  status: 'online' | 'offline' | 'maintenance' | 'fault'
  location: string
  operator: string
  commissionDate: string
  lastMaintenance: string
  nextMaintenance: string
  efficiency: number
  availability: number
  currentOutput: number
  utilizationRate: number
  fuelType?: string
  emissionFactor?: number
  operatingCost: number
  maintenanceCost: number
  capabilities: {
    observable: boolean
    measurable: boolean
    adjustable: boolean
    controllable: boolean
  }
}

interface UnitStatistics {
  totalUnits: number
  onlineUnits: number
  totalCapacity: number
  currentOutput: number
  avgEfficiency: number
  avgAvailability: number
  typeDistribution: Array<{
    type: string
    count: number
    capacity: number
  }>
}

export default function UnitsPage() {
  const [units, setUnits] = useState<PowerUnit[]>([])
  const [statistics, setStatistics] = useState<UnitStatistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('list')
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [_selectedUnit, _setSelectedUnit] = useState<PowerUnit | null>(null)
  const [_showAddModal, _setShowAddModal] = useState(false)

  // 获取机组数据
  const fetchUnits = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        ...(searchTerm && { search: searchTerm }),
        ...(typeFilter !== 'all' && { type: typeFilter }),
        ...(statusFilter !== 'all' && { status: statusFilter })
      })

      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl(`/api/data/units?${params}`))
      const data = await response.json()

      if (data.success) {
        setUnits(data.data.units)
        setStatistics(data.data.statistics)
      }
    } catch (error) {
      console.error('获取机组数据失败:', error)
    } finally {
      setLoading(false)
    }
  }, [searchTerm, typeFilter, statusFilter])

  useEffect(() => {
    fetchUnits()
  }, [fetchUnits])

  // 搜索处理
  const handleSearch = () => {
    fetchUnits()
  }

  // 重置筛选
  const resetFilters = () => {
    setSearchTerm('')
    setTypeFilter('all')
    setStatusFilter('all')
    fetchUnits()
  }

  // 导出数据
  const exportData = async () => {
    try {
      const apiBaseUrl = getApiBaseUrl()
      const response = await fetch(`${apiBaseUrl}/api/data/export-units`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'excel',
          filters: {
            search: searchTerm,
            type: typeFilter !== 'all' ? typeFilter : undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined
          }
        })
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `units_data_${new Date().toISOString().split('T')[0]}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('导出失败:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      online: { label: '在线', variant: 'success' as const, icon: CheckCircle },
      offline: { label: '离线', variant: 'secondary' as const, icon: XCircle },
      maintenance: { label: '维护', variant: 'warning' as const, icon: Settings },
      fault: { label: '故障', variant: 'destructive' as const, icon: AlertTriangle }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.offline
    const IconComponent = config.icon
    
    return (
      <div className="flex items-center space-x-1">
        <IconComponent className="w-4 h-4" />
        <Badge variant={config.variant}>{config.label}</Badge>
      </div>
    )
  }

  const getTypeLabel = (type: string) => {
    const typeLabels = {
      thermal: '火电',
      gas: '燃气',
      hydro: '水电',
      wind: '风电',
      solar: '光伏',
      nuclear: '核电',
      storage: '储能',
      load: '负荷'
    }
    return typeLabels[type as keyof typeof typeLabels] || type
  }

  const getTypeIcon = (type: string) => {
    const typeIcons = {
      thermal: '🔥',
      gas: '⛽',
      hydro: '💧',
      wind: '💨',
      solar: '☀️',
      nuclear: '⚛️',
      storage: '🔋',
      load: '⚡'
    }
    return typeIcons[type as keyof typeof typeIcons] || '⚙️'
  }

  const tabs = [
    { id: 'list', label: '机组列表', icon: Settings },
    { id: 'statistics', label: '统计分析', icon: Activity },
    { id: 'capabilities', label: '四可能力', icon: CheckCircle }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="flex justify-end mb-spacing-lg">
            <div className="flex items-center gap-spacing-sm">
              <Button variant="outline" onClick={exportData}>
                <Download className="w-4 h-4 mr-2" /> 导出数据
              </Button>
              <Button variant="electric" onClick={() => _setShowAddModal(true)}>
                <Plus className="w-4 h-4 mr-2" /> 添加机组
              </Button>
            </div>
          </div>

          {/* 统计概览 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">总机组数</p>
                  <p className="text-2xl font-bold text-foreground">
                    {statistics?.totalUnits || 0}
                  </p>
                </div>
                <Settings className="w-8 h-8 text-electric-blue" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">在线机组</p>
                  <p className="text-2xl font-bold text-foreground">
                    {statistics?.onlineUnits || 0}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-status-success" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">总装机容量</p>
                  <p className="text-2xl font-bold text-foreground">
                    {statistics ? (statistics.totalCapacity / 1000).toFixed(1) : 0} GW
                  </p>
                </div>
                <Zap className="w-8 h-8 text-status-warning" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">当前出力</p>
                  <p className="text-2xl font-bold text-foreground">
                    {statistics ? (statistics.currentOutput / 1000).toFixed(1) : 0} GW
                  </p>
                </div>
                <Activity className="w-8 h-8 text-electric-purple" />
              </div>
            </Card>
            </div>
          </div>

          {/* 筛选和搜索 */}
          <div className="page-section">
            <Card className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">搜索</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground-muted" />
                  <Input
                    placeholder="机组名称或编号"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">机组类型</label>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                >
                  <option value="all">全部类型</option>
                  <option value="thermal">火电</option>
                  <option value="gas">燃气</option>
                  <option value="hydro">水电</option>
                  <option value="wind">风电</option>
                  <option value="solar">光伏</option>
                  <option value="nuclear">核电</option>
                  <option value="storage">储能</option>
                  <option value="load">负荷</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">运行状态</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-background-tertiary border border-border rounded-lg text-foreground focus-ring"
                >
                  <option value="all">全部状态</option>
                  <option value="online">在线</option>
                  <option value="offline">离线</option>
                  <option value="maintenance">维护</option>
                  <option value="fault">故障</option>
                </select>
              </div>

              <div className="flex items-end space-x-2">
                <Button variant="electric" onClick={handleSearch} className="flex-1">
                  <Search className="w-4 h-4 mr-2" />
                  搜索
                </Button>
                <Button variant="outline" onClick={resetFilters}>
                  <Filter className="w-4 h-4" />
                </Button>
              </div>
            </div>
            </Card>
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
              {activeTab === 'list' && (
                <div className="space-y-6">
                  {loading ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-electric-blue mx-auto mb-4"></div>
                        <p className="text-foreground-muted">加载机组数据...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-background-tertiary">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              机组信息
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              类型
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              装机容量
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              当前出力
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              利用率
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              效率
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              状态
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase">
                              操作
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                          {units.map((unit) => (
                            <tr key={unit.id} className="hover:bg-background-tertiary transition-colors">
                              <td className="px-6 py-4">
                                <div>
                                  <div className="text-sm font-medium text-foreground">{unit.name}</div>
                                  <div className="text-sm text-foreground-muted">{unit.code}</div>
                                  <div className="text-xs text-foreground-muted">{unit.location}</div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center space-x-2">
                                  <span className="text-lg">{getTypeIcon(unit.type)}</span>
                                  <span className="text-sm text-foreground-muted">{getTypeLabel(unit.type)}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-muted">
                                {unit.capacity.toFixed(1)} MW
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-muted">
                                {unit.currentOutput.toFixed(1)} MW
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center space-x-2">
                                  <div className="w-16 bg-gray-700 rounded-full h-2">
                                    <div 
                                      className="bg-blue-500 h-2 rounded-full" 
                                      style={{ width: `${unit.utilizationRate}%` }}
                                    ></div>
                                  </div>
                                  <span className="text-sm text-foreground-muted">{unit.utilizationRate.toFixed(1)}%</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-muted">
                                {unit.efficiency.toFixed(1)}%
                              </td>
                              <td className="px-6 py-4">
                                {getStatusBadge(unit.status)}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => _setSelectedUnit(unit)}
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'statistics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h3 className="text-lg font-semibold text-foreground mb-4">机组类型分布</h3>
                      {statistics && (
                        <div className="space-y-3">
                          {statistics.typeDistribution.map((item, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                              <div className="flex items-center space-x-3">
                                <span className="text-lg">{getTypeIcon(item.type)}</span>
                                <span className="text-foreground">{getTypeLabel(item.type)}</span>
                              </div>
                              <div className="text-right">
                                <div className="text-foreground font-semibold">{item.count} 台</div>
                                <div className="text-foreground-muted text-sm">{(item.capacity / 1000).toFixed(1)} GW</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>

                    <Card className="p-6">
                      <h3 className="text-lg font-semibold text-foreground mb-4">性能指标</h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">平均效率</span>
                          <span className="text-foreground font-semibold">
                            {statistics ? statistics.avgEfficiency.toFixed(1) : 0}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">平均可用率</span>
                          <span className="text-foreground font-semibold">
                            {statistics ? statistics.avgAvailability.toFixed(1) : 0}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">总利用率</span>
                          <span className="text-foreground font-semibold">
                            {statistics ? ((statistics.currentOutput / statistics.totalCapacity) * 100).toFixed(1) : 0}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-foreground-muted">在线率</span>
                          <span className="text-foreground font-semibold">
                            {statistics ? ((statistics.onlineUnits / statistics.totalUnits) * 100).toFixed(1) : 0}%
                          </span>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'capabilities' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">机组&quot;四可&quot;能力统计</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {units.slice(0, 6).map((unit) => (
                      <Card key={unit.id} className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-semibold text-foreground">{unit.name}</h4>
                          <span className="text-lg">{getTypeIcon(unit.type)}</span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex items-center space-x-2">
                            <CheckCircle className={`w-5 h-5 ${unit.capabilities.observable ? 'text-green-400' : 'text-foreground-muted'}`} />
                            <span className="text-foreground-muted">可观测</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className={`w-5 h-5 ${unit.capabilities.measurable ? 'text-green-400' : 'text-foreground-muted'}`} />
                            <span className="text-foreground-muted">可测量</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className={`w-5 h-5 ${unit.capabilities.adjustable ? 'text-green-400' : 'text-foreground-muted'}`} />
                            <span className="text-foreground-muted">可调节</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className={`w-5 h-5 ${unit.capabilities.controllable ? 'text-green-400' : 'text-foreground-muted'}`} />
                            <span className="text-foreground-muted">可控制</span>
                          </div>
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
