'use client'

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import { DataTable, FilterPanel, StatusBadge } from '@/components/shared'
import { Download, Eye, TrendingUp, TrendingDown } from 'lucide-react'

interface TradingRecord {
  id: string
  unitId: string
  unitName: string
  tradingDate: string
  strategy: string
  totalQuantity: number
  avgPrice: number
  status: 'pending' | 'cleared' | 'rejected' | 'cancelled'
  clearedQuantity?: number
  clearedPrice?: number
  revenue?: number
  createdAt: string
}

export default function TradingHistoryPage() {
  const [records, setRecords] = useState<TradingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  })

  // 获取交易历史记录
  const fetchTradingHistory = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(dateRange.start && { start_date: dateRange.start }),
        ...(dateRange.end && { end_date: dateRange.end })
      })

      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl(`/api/trading/records?${params}`))
      const data = await response.json()

      if (data.success) {
        setRecords(data.data)
        setPagination(prev => ({
          ...prev,
          total: data.pagination.total,
          totalPages: data.pagination.totalPages
        }))
      }
    } catch (error) {
      console.error('获取交易历史失败:', error)
    } finally {
      setLoading(false)
    }
  }, [pagination.page, pagination.limit, searchTerm, statusFilter, dateRange.start, dateRange.end])

  useEffect(() => {
    fetchTradingHistory()
  }, [fetchTradingHistory])

  // 搜索处理
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }))
    fetchTradingHistory()
  }

  // 重置筛选
  const resetFilters = () => {
    setSearchTerm('')
    setStatusFilter('all')
    setDateRange({ start: '', end: '' })
    setPagination(prev => ({ ...prev, page: 1 }))
    fetchTradingHistory()
  }

  // 导出数据
  const handleExport = async () => {
    try {
      const { getFullApiUrl } = await import('@/utils/api-helper')
      const response = await fetch(getFullApiUrl('/api/trading/export'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'excel',
          filters: {
            search: searchTerm,
            status: statusFilter !== 'all' ? statusFilter : undefined,
            start_date: dateRange.start,
            end_date: dateRange.end
          }
        })
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `trading_history_${new Date().toISOString().split('T')[0]}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('导出失败:', error)
    }
  }

  // 状态徽章现在使用共享的StatusBadge组件

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 2
    }).format(amount)
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="flex justify-end mb-spacing-lg">
            <button className="btn-electric button-sm" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" /> 导出数据
            </button>
          </div>

          {/* 筛选和搜索 */}
          <div className="page-section">
            <FilterPanel
            fields={[
              {
                key: 'search',
                label: '搜索',
                type: 'search',
                placeholder: '机组名称或ID',
                value: searchTerm,
                onChange: (value) => setSearchTerm(value as string)
              },
              {
                key: 'status',
                label: '状态',
                type: 'select',
                value: statusFilter,
                onChange: (value) => setStatusFilter(value as string),
                options: [
                  { value: 'all', label: '全部状态' },
                  { value: 'pending', label: '待出清' },
                  { value: 'cleared', label: '已出清' },
                  { value: 'rejected', label: '已拒绝' },
                  { value: 'cancelled', label: '已取消' }
                ]
              },
              {
                key: 'startDate',
                label: '开始日期',
                type: 'date',
                value: dateRange.start,
                onChange: (value) => setDateRange(prev => ({ ...prev, start: value as string }))
              },
              {
                key: 'endDate',
                label: '结束日期',
                type: 'date',
                value: dateRange.end,
                onChange: (value) => setDateRange(prev => ({ ...prev, end: value as string }))
              }
            ]}
            onSearch={handleSearch}
            onReset={resetFilters}
            resultCount={pagination.total}
            loading={loading}
            />
          </div>

          {/* 交易记录表格 */}
          <div className="page-section">
            <DataTable
            columns={[
              {
                key: 'unitInfo',
                title: '机组信息',
                render: (_, record) => (
                  <div>
                    <div className="text-body-small font-medium text-foreground">{record.unitName}</div>
                    <div className="text-caption text-foreground-muted">{record.unitId}</div>
                  </div>
                )
              },
              {
                key: 'tradingDate',
                title: '交易日期',
                className: 'text-body-small',
                render: (value) => new Date(value as string).toLocaleDateString()
              },
              {
                key: 'strategy',
                title: '策略',
                className: 'text-body-small'
              },
              {
                key: 'bidInfo',
                title: '申报量/价',
                render: (_, record) => (
                  <div>
                    <div className="text-body-small text-foreground">
                      {record.totalQuantity} MW
                    </div>
                    <div className="text-caption text-foreground-muted">
                      ¥{record.avgPrice}/MWh
                    </div>
                  </div>
                )
              },
              {
                key: 'clearingResult',
                title: '出清结果',
                render: (_, record) => record.clearedQuantity ? (
                  <div>
                    <div className="text-body-small text-foreground">
                      {record.clearedQuantity} MW
                    </div>
                    <div className="text-caption text-foreground-muted">
                      ¥{record.clearedPrice}/MWh
                    </div>
                  </div>
                ) : (
                  <span className="text-body-small text-foreground-muted">-</span>
                )
              },
              {
                key: 'status',
                title: '状态',
                render: (value) => <StatusBadge status={value as string} />
              },
              {
                key: 'revenue',
                title: '收益',
                render: (value) => value ? (
                  <div className="flex-start">
                    {(value as number) > 0 ? (
                      <TrendingUp className="w-4 h-4 text-status-success mr-1" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-status-error mr-1" />
                    )}
                    <span className={`text-body-small font-medium ${
                      (value as number) > 0 ? 'text-status-success' : 'text-status-error'
                    }`}>
                      {formatCurrency(value as number)}
                    </span>
                  </div>
                ) : (
                  <span className="text-body-small text-foreground-muted">-</span>
                )
              },
              {
                key: 'actions',
                title: '操作',
                render: (_, record) => (
                  <button
                    className="btn-outline button-sm"
                    onClick={() => console.log('查看详情:', record.id)}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )
              }
            ]}
            data={records}
            loading={loading}
            pagination={pagination}
            onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
            emptyMessage="暂无交易记录"
            />
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
