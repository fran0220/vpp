'use client'

import React from 'react'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCurrency, formatPower, formatPercent } from '@/utils/format'

interface MetricCardProps {
  title: string
  value: string | number
  icon?: LucideIcon
  trend?: {
    value: number
    label: string
    direction: 'up' | 'down' | 'neutral'
  }
  suffix?: string
  description?: string
  color?: 'blue' | 'green' | 'red' | 'orange' | 'purple' | 'cyan'
  variant?: 'default' | 'compact' | 'detailed'
  className?: string
  onClick?: () => void
}

export default function MetricCard({
  title,
  value,
  icon: Icon,
  trend,
  suffix,
  description,
  color = 'blue',
  variant = 'default',
  className = '',
  onClick
}: MetricCardProps) {
  const colorClasses = {
    blue: 'text-electric-blue bg-electric-blue/20',
    green: 'text-electric-green bg-electric-green/20',
    red: 'text-electric-red bg-electric-red/20',
    orange: 'text-electric-orange bg-electric-orange/20',
    purple: 'text-electric-purple bg-electric-purple/20',
    cyan: 'text-electric-cyan bg-electric-cyan/20'
  }

  const iconBgColors = {
    blue: 'bg-electric-blue',
    green: 'bg-electric-green',
    red: 'bg-electric-red',
    orange: 'bg-electric-orange',
    purple: 'bg-electric-purple',
    cyan: 'bg-electric-cyan'
  }

  const trendColors = {
    up: 'text-status-success',
    down: 'text-status-error',
    neutral: 'text-foreground-muted'
  }

  const paddingClass = variant === 'compact' ? 'p-spacing-md' : 'p-spacing-lg'
  const isClickable = !!onClick

  return (
    <div 
      className={cn(
        "metric-card",
        paddingClass,
        isClickable && "cursor-pointer hover:scale-105 transition-transform",
        className
      )}
      onClick={onClick}
    >
      <div className="flex-between">
        <div className="flex-1">
          <p className="metric-label">{title}</p>
          <div className="flex-start gap-2">
            <p className={cn("power-metric-value", colorClasses[color])}>
              {typeof value === 'number'
                ? (suffix?.includes('MW')
                    ? formatPower(value, 'MW')
                    : suffix?.includes('/MWh')
                      ? formatCurrency(value, '¥', { decimals: 2 })
                      : formatCurrency(value, ''))
                : value}
              {typeof value !== 'number' && suffix && (
                <span className="text-body ml-1">{suffix}</span>
              )}
            </p>
          </div>
          
          {trend && (
            <div className={cn("status-indicator text-caption", trendColors[trend.direction])}>
              <span>{trend.direction === 'up' ? '↗' : trend.direction === 'down' ? '↘' : '→'}</span>
              <span>{formatPercent(trend.value)}</span>
              <span className="ml-1">{trend.label}</span>
            </div>
          )}

          {description && variant === 'detailed' && (
            <p className="text-caption text-foreground-muted mt-1">
              {description}
            </p>
          )}
        </div>

        {Icon && (
          <div className="relative">
            <div className={cn(
              "absolute inset-0 rounded-full blur-lg hover:blur-xl transition-all duration-300",
              colorClasses[color]
            )}></div>
            <div className={cn(
              "relative p-4 rounded-xl shadow-glow",
              iconBgColors[color]
            )}>
              <Icon className="w-8 h-8 text-background" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
