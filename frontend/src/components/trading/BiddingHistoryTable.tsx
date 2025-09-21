'use client'

import { useState, useEffect, useCallback } from 'react'

interface BiddingRecord {
  id: string
  unitId: string
  timestamp: string
  status: string
  strategy: string
  totalQuantity: number
  avgPrice: number
  clearedQuantity?: number
  clearedPrice?: number
  revenue?: number
}

const BiddingHistoryTable = () => {
  const [records, setRecords] = useState<BiddingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState({
    status: '',
    unitId: '',
    strategy: ''
  })

  const fetchHistory = useCallback(async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(filters.status && { status: filters.status }),
        ...(filters.unitId && { unit_id: filters.unitId }),
        ...(filters.strategy && { strategy: filters.strategy })
      })

      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl(`/api/trading/history?${params}`))
      if (response.ok) {
        const data = await response.json()
        setRecords(data.data)
        setTotalPages(data.pagination.totalPages)
        setCurrentPage(data.pagination.page)
      }
    } catch (_error) {
      console.error('Failed to fetch bidding history:', _error)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchHistory(currentPage)
  }, [currentPage, fetchHistory])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'cleared': return 'text-status-success bg-status-success/20'
      case 'submitted': return 'text-electric-blue bg-electric-blue/15'
      case 'rejected': return 'text-status-error bg-status-error/20'
      default: return 'text-foreground-muted bg-background-tertiary'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'cleared': return '已出清'
      case 'submitted': return '已提交'
      case 'rejected': return '已拒绝'
      default: return status
    }
  }

  const getStrategyLabel = (strategy: string) => {
    switch (strategy) {
      case 'conservative': return '保守策略'
      case 'balanced': return '平衡策略'
      case 'aggressive': return '激进策略'
      default: return strategy
    }
  }

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value })
    setCurrentPage(1) // 重置到第一页
  }

  if (loading) {
    return (
      <div className="card-electric rounded-lg p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">历史记录</h2>
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-background-tertiary rounded"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="card-electric rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">历史记录</h2>
        <button
          onClick={() => fetchHistory(currentPage)}
          className="btn-ghost-electric button-sm"
        >
          🔄 刷新
        </button>
      </div>

      {/* 筛选器 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">状态</label>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="select-base"
          >
            <option value="">全部状态</option>
            <option value="cleared">已出清</option>
            <option value="submitted">已提交</option>
            <option value="rejected">已拒绝</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">机组</label>
          <select
            value={filters.unitId}
            onChange={(e) => handleFilterChange('unitId', e.target.value)}
            className="select-base"
          >
            <option value="">全部机组</option>
            <option value="UNIT-001">UNIT-001</option>
            <option value="UNIT-002">UNIT-002</option>
            <option value="UNIT-003">UNIT-003</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">策略</label>
          <select
            value={filters.strategy}
            onChange={(e) => handleFilterChange('strategy', e.target.value)}
            className="select-base"
          >
            <option value="">全部策略</option>
            <option value="conservative">保守策略</option>
            <option value="balanced">平衡策略</option>
            <option value="aggressive">激进策略</option>
          </select>
        </div>
      </div>

      {/* 表格 */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-background-tertiary">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                时间
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                机组
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                状态
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                策略
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                总电量
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                平均价格
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                收益
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-foreground-muted uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-background-card divide-y divide-border">
            {records.map((record) => (
              <tr key={record.id} className="hover:bg-background-hover">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {new Date(record.timestamp).toLocaleString('zh-CN')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {record.unitId}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(record.status)}`}>
                    {getStatusLabel(record.status)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {getStrategyLabel(record.strategy)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {record.totalQuantity} MW
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  ¥{record.avgPrice.toFixed(2)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {record.revenue ? `¥${record.revenue.toLocaleString()}` : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <button className="btn-ghost-electric button-sm mr-2">
                    查看
                  </button>
                  {record.status === 'submitted' && (
                    <button className="btn-ghost-electric button-sm">
                      撤销
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <div className="text-sm text-foreground-muted">
            第 {currentPage} 页，共 {totalPages} 页
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="btn-ghost-electric button-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              上一页
            </button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const page = i + 1
              return (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`button-sm rounded-md text-sm ${
                    currentPage === page
                      ? 'btn-electric'
                      : 'btn-ghost-electric'
                  }`}
                >
                  {page}
                </button>
              )
            })}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="btn-ghost-electric button-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              下一页
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default BiddingHistoryTable
