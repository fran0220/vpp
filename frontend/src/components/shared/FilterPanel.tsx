'use client'

import React from 'react'
// 移除shadcn/ui组件导入，使用标准CSS类
import { Search, RotateCcw } from 'lucide-react'

interface FilterField {
  key: string
  label: string
  type: 'text' | 'select' | 'date' | 'search'
  placeholder?: string
  options?: { value: string; label: string }[]
  value: string | number | boolean | null
  onChange: (value: string | number | boolean | null) => void
  className?: string
}

interface FilterPanelProps {
  fields: FilterField[]
  onSearch?: () => void
  onReset?: () => void
  resultCount?: number
  loading?: boolean
  className?: string
  layout?: 'grid' | 'flex'
  columns?: number
}

export default function FilterPanel({
  fields,
  onSearch,
  onReset,
  resultCount,
  loading = false,
  className = "",
  layout = 'grid',
  columns = 4
}: FilterPanelProps) {
  const gridClass = layout === 'grid' 
    ? `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${columns} gap-4`
    : 'responsive-flex-col gap-4'

  return (
    <div className={`card-electric p-spacing-lg ${className}`}>
      <div className={gridClass}>
        {fields.map((field) => (
          <div key={field.key} className={`form-group ${field.className || ''}`}>
            <label className="form-label">{field.label}</label>
            {field.type === 'search' ? (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground-muted" />
                <input
                  placeholder={field.placeholder}
                  value={typeof field.value === 'string' || typeof field.value === 'number' ? field.value : ''}
                  onChange={(e) => field.onChange(e.target.value)}
                  className="form-input pl-10"
                  onKeyPress={(e) => e.key === 'Enter' && onSearch?.()}
                />
              </div>
            ) : field.type === 'select' ? (
              <select
                value={typeof field.value === 'string' || typeof field.value === 'number' ? field.value : ''}
                onChange={(e) => field.onChange(e.target.value)}
                className="select-base"
              >
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'date' ? (
              <input
                type="date"
                value={typeof field.value === 'string' || typeof field.value === 'number' ? field.value : ''}
                onChange={(e) => field.onChange(e.target.value)}
                className="form-input"
              />
            ) : (
              <input
                placeholder={field.placeholder}
                value={typeof field.value === 'string' || typeof field.value === 'number' ? field.value : ''}
                onChange={(e) => field.onChange(e.target.value)}
                className="form-input"
              />
            )}
          </div>
        ))}
      </div>

      <div className="flex-between mt-spacing-md">
        <div className="button-group">
          {onSearch && (
            <button 
              className="btn-electric" 
              onClick={onSearch}
              disabled={loading}
            >
              <Search className="w-4 h-4 mr-2" />
              搜索
            </button>
          )}
          {onReset && (
            <button 
              className="btn-ghost-electric" 
              onClick={onReset}
              disabled={loading}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              重置
            </button>
          )}
        </div>
        
        {typeof resultCount === 'number' && (
          <div className="text-body-small text-foreground-muted">
            共 {resultCount.toLocaleString()} 条记录
          </div>
        )}
      </div>
    </div>
  )
}