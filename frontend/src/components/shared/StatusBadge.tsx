'use client'

import React from 'react'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type StatusVariant = 
  | 'success' | 'warning' | 'error' | 'info' | 'neutral'
  | 'active' | 'inactive' | 'pending' | 'completed' | 'cancelled'

interface StatusConfig {
  label: string
  className: string
  icon?: LucideIcon
}

interface StatusBadgeProps {
  status: string
  variant?: StatusVariant
  customConfig?: Record<string, StatusConfig>
  showIcon?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const defaultStatusConfigs: Record<string, StatusConfig> = {
  // 通用状态
  active: { label: '运行中', className: 'power-status-normal' },
  inactive: { label: '停用', className: 'power-status-offline' },
  maintenance: { label: '维护中', className: 'power-status-warning' },
  suspended: { label: '暂停', className: 'power-status-critical' },
  
  // 交易状态
  pending: { label: '待处理', className: 'badge-warning' },
  cleared: { label: '已出清', className: 'badge-success' },
  rejected: { label: '已拒绝', className: 'badge-error' },
  cancelled: { label: '已取消', className: 'badge-neutral' },
  completed: { label: '已完成', className: 'badge-success' },
  
  // 认证状态
  certified: { label: '已认证', className: 'badge-success' },
  uncertified: { label: '未认证', className: 'badge-warning' },
  expired: { label: '已过期', className: 'badge-error' },
  
  // 风险级别
  low: { label: '低风险', className: 'badge-success' },
  medium: { label: '中风险', className: 'badge-warning' },
  high: { label: '高风险', className: 'badge-error' },
  critical: { label: '严重', className: 'badge-error' },
  
  // 日志级别
  debug: { label: 'DEBUG', className: 'badge-neutral' },
  info: { label: 'INFO', className: 'badge-info' },
  warning: { label: 'WARN', className: 'badge-warning' },
  error: { label: 'ERROR', className: 'badge-error' },
  
  // 通用
  online: { label: '在线', className: 'badge-success' },
  offline: { label: '离线', className: 'badge-error' },
  connecting: { label: '连接中', className: 'badge-warning' },
  unknown: { label: '未知', className: 'badge-neutral' }
}

const variantConfigs: Record<StatusVariant, StatusConfig> = {
  success: { label: '成功', className: 'badge-success' },
  warning: { label: '警告', className: 'badge-warning' },
  error: { label: '错误', className: 'badge-error' },
  info: { label: '信息', className: 'badge-info' },
  neutral: { label: '正常', className: 'badge-neutral' },
  active: { label: '激活', className: 'power-status-normal' },
  inactive: { label: '未激活', className: 'power-status-offline' },
  pending: { label: '等待中', className: 'badge-warning' },
  completed: { label: '已完成', className: 'badge-success' },
  cancelled: { label: '已取消', className: 'badge-neutral' }
}

const sizeClasses = {
  sm: 'text-xs px-2 py-1',
  md: 'text-sm px-3 py-1.5', 
  lg: 'text-base px-4 py-2'
}

export default function StatusBadge({
  status,
  variant,
  customConfig,
  showIcon = false,
  size = 'md',
  className = ''
}: StatusBadgeProps) {
  // 确定配置来源优先级: customConfig > variant > defaultStatusConfigs
  let config: StatusConfig

  if (customConfig && customConfig[status]) {
    config = customConfig[status]
  } else if (variant) {
    config = variantConfigs[variant]
  } else {
    config = defaultStatusConfigs[status] || { 
      label: status, 
      className: 'badge-neutral' 
    }
  }

  const IconComponent = config.icon

  return (
    <span className={cn(
      "status-indicator inline-flex items-center gap-1 font-medium rounded-full",
      config.className,
      sizeClasses[size],
      "interactive-hover",
      className
    )}>
      {showIcon && IconComponent && (
        <IconComponent className="w-3 h-3" />
      )}
      {config.label}
    </span>
  )
}