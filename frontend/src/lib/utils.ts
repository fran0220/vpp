import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 电力系统专用工具函数
export function formatPower(value: number, unit: string = 'MW'): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(2)} G${unit}`
  } else if (value >= 1) {
    return `${value.toFixed(2)} ${unit}`
  } else {
    return `${(value * 1000).toFixed(0)} k${unit}`
  }
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`
}

export function formatCurrency(value: number, currency: string = '¥'): string {
  return `${currency}${value.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`
}

export function getStatusColor(status: string): string {
  // 使用主题令牌，避免直接使用 Tailwind 预设色值
  const statusColors = {
    active: 'text-status-success',
    online: 'text-status-success',
    inactive: 'text-foreground-muted',
    offline: 'text-foreground-muted',
    maintenance: 'text-status-warning',
    warning: 'text-status-warning',
    suspended: 'text-status-error',
    error: 'text-status-error',
  }
  return statusColors[status as keyof typeof statusColors] || 'text-foreground-muted'
}

export function getStatusBadgeVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' {
  const statusVariants = {
    active: 'success' as const,
    online: 'success' as const,
    inactive: 'secondary' as const,
    offline: 'secondary' as const,
    maintenance: 'warning' as const,
    warning: 'warning' as const,
    suspended: 'destructive' as const,
    error: 'destructive' as const
  }
  return statusVariants[status as keyof typeof statusVariants] || 'outline'
}

export function generateElectricGradient(color1: string, color2: string): string {
  return `linear-gradient(135deg, ${color1} 0%, ${color2} 100%)`
}
