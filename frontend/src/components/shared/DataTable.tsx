'use client'

import React from 'react'
// 移除Button组件导入，使用标准CSS类
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type ColumnRender<T> = (value: unknown, record: T, index: number) => React.ReactNode

export interface Column<T = unknown> {
  key: string
  title: string
  className?: string
  render?: ColumnRender<T>
}

interface PaginationInfo {
  page: number
  totalPages: number
  total: number
  limit: number
}

interface DataTableProps<T = unknown> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  pagination?: PaginationInfo
  onPageChange?: (page: number) => void
  emptyMessage?: string
  className?: string
}

export default function DataTable<T = unknown>({
  columns,
  data,
  loading = false,
  pagination,
  onPageChange,
  emptyMessage = "暂无数据",
  className = ""
}: DataTableProps<T>) {
  return (
    <div className={`card-electric overflow-hidden ${className}`}>
      <div className="table-container">
        <table className="table-electric">
          <thead className="table-header">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={`table-head-cell ${column.className || ''}`}>
                  {column.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="table-body-cell text-center py-spacing-3xl">
                  <div className="flex-center">
                    <div className="loading-spinner"></div>
                    <span className="ml-2 text-foreground-muted">加载中...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="table-body-cell text-center py-spacing-3xl text-foreground-muted">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((record, index) => {
                const rowKey = (record as { id?: string | number }).id ?? index
                return (
                  <tr key={String(rowKey)} className="table-body-row">
                    {columns.map((column) => {
                      const value: unknown = (record as unknown as Record<string, unknown>)[column.key]
                      return (
                        <td key={String(column.key)} className={`table-body-cell ${column.className || ''}`}>
                          {column.render ? column.render(value, record, index) : (value as React.ReactNode)}
                        </td>
                      )
                    })}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      {pagination && pagination.totalPages > 1 && (
        <div className="px-spacing-lg py-spacing-md border-t border-border flex-between">
          <div className="text-body-small text-foreground-muted">
            第 {pagination.page} 页，共 {pagination.totalPages} 页，总计 {pagination.total.toLocaleString()} 条记录
          </div>
          <div className="nav-item-content">
            <button
              className="btn-ghost-electric button-sm"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange?.(pagination.page - 1)}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              上一页
            </button>
            <button
              className="btn-ghost-electric button-sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange?.(pagination.page + 1)}
            >
              下一页
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Helper to define typed columns with good inference
export function defineColumns<T>() {
  return function <C extends Column<T>[]>(cols: C) { return cols }
}
