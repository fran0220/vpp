'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
// import { useUnitStatus, useWebSocketStatus } from '@/hooks/useWebSocket' // 数据页面不使用WebSocket
import { apiGet, API_ENDPOINTS } from '@/lib/api'
import DataExportModal from './DataExportModal'

interface Unit {
  unitId: string
  name: string
  type: string
  status: string
  capacity: number
  currentOutput: number
  efficiency: number
  location: string
}

const UnitDataViewer = () => {
  const [units, setUnits] = useState<Unit[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    status: '',
    type: ''
  })
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null)

  // 注意：数据页面不使用WebSocket，避免与仪表盘冲突
  // const { unitStatuses, getUnitStatus, lastUpdate: _lastUpdate } = useUnitStatus()
  // const { isConnected } = useWebSocketStatus()
  const isConnected = false // 数据页面使用API获取数据，不依赖WebSocket

  // 数据页面使用API获取机组状态，不依赖WebSocket
  const unitStatuses = useMemo(() => new Map(), [])
  const getUnitStatus = useCallback(() => null, [])
  const _lastUpdate = null
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  const fetchUnits = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        ...(filters.status && { status: filters.status }),
        ...(filters.type && { unit_type: filters.type })
      })

      const data = await apiGet<{data: Unit[]}>(`${API_ENDPOINTS.data.units}?${params}`)
      setUnits(data.data)
    } catch (_error) {
      console.error('获取机组数据失败:', _error)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchUnits()
  }, [fetchUnits])

  // 当收到实时机组状态更新时，更新对应的机组数据
  // 注意：由于WebSocket已禁用，此useEffect不会执行
  useEffect(() => {
    // unitStatuses 始终为空Map，此代码块不会执行
    // if (unitStatuses.size > 0) {
    //   setUnits(prevUnits =>
    //     prevUnits.map(unit => {
    //       const realtimeStatus = getUnitStatus(unit.unitId)
    //       if (realtimeStatus) {
    //         return {
    //           ...unit,
    //           status: realtimeStatus.status,
    //           currentOutput: realtimeStatus.currentOutput,
    //           efficiency: realtimeStatus.efficiency
    //         }
    //       }
    //       return unit
    //     })
    //   )
    // }
  }, [unitStatuses, getUnitStatus])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'text-status-success bg-status-success/15'
      case 'standby': return 'text-status-warning bg-status-warning/15'
      case 'maintenance': return 'text-status-error bg-status-error/15'
      default: return 'text-foreground-muted bg-background-tertiary'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'running': return '运行中'
      case 'standby': return '待机'
      case 'maintenance': return '维护中'
      default: return status
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'thermal': return '火电'
      case 'hydro': return '水电'
      case 'wind': return '风电'
      case 'solar': return '光伏'
      default: return type
    }
  }

  const handleUnitClick = (unitId: string) => {
    setSelectedUnit(selectedUnit === unitId ? null : unitId)
  }

  return (
    <div className="card-electric rounded-lg p-spacing-lg">
      <div className="flex items-center justify-between mb-spacing-lg">
        <div className="flex items-center space-x-4">
          <h2 className="text-heading-3 text-foreground">机组信息</h2>
          {isConnected && (
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-status-success rounded-full animate-pulse"></div>
              <span className="text-xs text-status-success">实时监控</span>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <button onClick={() => setIsExportModalOpen(true)} className="btn-electric button-sm">📤 导出</button>
          <button onClick={fetchUnits} className="btn-ghost-electric button-sm">🔄 刷新</button>
        </div>
      </div>

      {/* 筛选器 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-spacing-lg">
        <div>
          <label className="block text-body-small text-foreground mb-spacing-xs">状态</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="select-base"
          >
            <option value="">全部状态</option>
            <option value="running">运行中</option>
            <option value="standby">待机</option>
            <option value="maintenance">维护中</option>
          </select>
        </div>
        <div>
          <label className="block text-body-small text-foreground mb-spacing-xs">类型</label>
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="select-base"
          >
            <option value="">全部类型</option>
            <option value="thermal">火电</option>
            <option value="hydro">水电</option>
            <option value="wind">风电</option>
            <option value="solar">光伏</option>
          </select>
        </div>
      </div>

      {/* 机组列表 */}
      {loading ? (
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-background-tertiary rounded"></div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {units.map((unit) => (
            <div
              key={unit.unitId}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                selectedUnit === unit.unitId ? 'border-electric-blue bg-electric-blue/10' : 'border-border hover:border-electric-blue/40'
              }`}
              onClick={() => handleUnitClick(unit.unitId)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div>
                    <h3 className="font-medium text-foreground">{unit.unitId}</h3>
                    <p className="text-sm text-foreground-muted">{unit.name}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(unit.status)}`}>
                      {getStatusLabel(unit.status)}
                    </span>
                    <span className="text-xs text-foreground-muted bg-background-tertiary px-2 py-1 rounded-full">
                      {getTypeLabel(unit.type)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-foreground">
                    {unit.currentOutput}/{unit.capacity} MW
                  </div>
                  <div className="text-xs text-foreground-muted">
                    效率: {(unit.efficiency * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* 展开的详细信息 */}
              {selectedUnit === unit.unitId && (
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <div className="text-xs text-foreground-muted">装机容量</div>
                      <div className="font-medium">{unit.capacity} MW</div>
                    </div>
                    <div>
                      <div className="text-xs text-foreground-muted">当前出力</div>
                      <div className="font-medium">{unit.currentOutput} MW</div>
                    </div>
                    <div>
                      <div className="text-xs text-foreground-muted">运行效率</div>
                      <div className="font-medium">{(unit.efficiency * 100).toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="text-xs text-foreground-muted">所在地区</div>
                      <div className="font-medium">{unit.location}</div>
                    </div>
                  </div>

                  {/* 出力进度条 */}
                  <div className="mt-4">
                    <div className="flex justify-between text-sm text-foreground-secondary mb-1">
                      <span>出力率</span>
                      <span>{((unit.currentOutput / unit.capacity) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-background-tertiary rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          unit.status === 'running' ? 'bg-status-success' :
                          unit.status === 'standby' ? 'bg-status-warning' : 'bg-status-error'
                        }`}
                        style={{ width: `${(unit.currentOutput / unit.capacity) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="mt-4 flex space-x-2">
                    <button className="btn-electric button-sm">查看详情</button>
                    <button className="btn-ghost-electric button-sm">历史数据</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {units.length === 0 && !loading && (
        <div className="text-center py-spacing-lg">
          <div className="text-foreground-muted text-4xl mb-spacing-sm">⚙️</div>
          <p className="text-foreground-muted">暂无机组数据</p>
        </div>
      )}

      {/* 统计信息 */}
      {units.length > 0 && (
        <div className="mt-spacing-lg pt-spacing-lg border-t border-border">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-electric-blue">{units.length}</div>
              <div className="text-sm text-foreground-secondary">总机组数</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-status-success">
                {units.filter(u => u.status === 'running').length}
              </div>
              <div className="text-sm text-foreground-secondary">运行中</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground">
                {units.reduce((sum, u) => sum + u.capacity, 0).toFixed(0)}
              </div>
              <div className="text-sm text-foreground-secondary">总容量 (MW)</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-electric-orange">
                {units.reduce((sum, u) => sum + u.currentOutput, 0).toFixed(0)}
              </div>
              <div className="text-sm text-foreground-secondary">当前出力 (MW)</div>
            </div>
          </div>
        </div>
      )}

      {/* 数据导出模态框 */}
      <DataExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        data={units as unknown as Record<string, string | number | boolean | null>[]}
        title="导出机组数据"
        defaultFilename="unit_data"
      />
    </div>
  )
}

export default UnitDataViewer
