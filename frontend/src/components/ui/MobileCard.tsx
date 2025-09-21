/**
 * 移动端优化卡片组件
 */

'use client'

import React, { ReactNode } from 'react'
import { useMobileClasses } from '@/hooks/useMobile'
import { ChevronRight, MoreVertical } from 'lucide-react'

interface MobileCardProps {
  children: ReactNode
  title?: string
  subtitle?: string
  icon?: ReactNode
  action?: ReactNode
  onClick?: () => void
  className?: string
  variant?: 'default' | 'compact' | 'detailed'
  showChevron?: boolean
  showMenu?: boolean
  onMenuClick?: () => void
}

export default function MobileCard({
  children,
  title,
  subtitle,
  icon,
  action,
  onClick,
  className = '',
  variant = 'default',
  showChevron = false,
  showMenu = false,
  onMenuClick
}: MobileCardProps) {
  const { getResponsiveClass, getTouchClass, isMobile } = useMobileClasses()

  const baseClasses = getResponsiveClass(
    'mobile-card bg-background-secondary border border-electric-blue/30 rounded-lg',
    'tablet-card bg-background-secondary border border-electric-blue/30 rounded-lg',
    'bg-background-secondary border border-electric-blue/30 rounded-lg p-6'
  )

  const touchClasses = getTouchClass(
    'touch-active',
    'hover:bg-background-tertiary hover:border-electric-blue/50'
  )

  const variantClasses = {
    default: isMobile ? 'p-4' : 'p-6',
    compact: isMobile ? 'p-3' : 'p-4',
    detailed: isMobile ? 'p-4 space-y-4' : 'p-6 space-y-6'
  }

  const cardClasses = `
    ${baseClasses}
    ${touchClasses}
    ${variantClasses[variant]}
    ${onClick ? 'cursor-pointer' : ''}
    ${className}
    transition-all duration-200
  `.trim()

  return (
    <div className={cardClasses} onClick={onClick}>
      {/* 卡片头部 */}
      {(title || subtitle || icon || action || showMenu) && (
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            {icon && (
              <div className="flex-shrink-0 text-electric-blue">
                {icon}
              </div>
            )}
            
            {(title || subtitle) && (
              <div className="flex-1 min-w-0">
                {title && (
                  <h3 className={`font-semibold text-foreground truncate ${
                    isMobile ? 'mobile-text-base' : 'text-lg'
                  }`}>
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className={`text-foreground/70 truncate ${
                    isMobile ? 'mobile-text-sm' : 'text-sm'
                  }`}>
                    {subtitle}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2 flex-shrink-0">
            {action && (
              <div className="flex-shrink-0">
                {action}
              </div>
            )}
            
            {showMenu && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onMenuClick?.()
                }}
                className={`p-2 rounded-lg hover:bg-background-tertiary transition-colors ${
                  isMobile ? 'mobile-button' : ''
                }`}
              >
                <MoreVertical className="w-4 h-4 text-foreground/70" />
              </button>
            )}
            
            {showChevron && (
              <ChevronRight className="w-5 h-5 text-foreground/50" />
            )}
          </div>
        </div>
      )}

      {/* 卡片内容 */}
      <div className="flex-1">
        {children}
      </div>
    </div>
  )
}

// 移动端统计卡片
interface MobileStatCardProps {
  title: string
  value: string | number
  unit?: string
  change?: {
    value: number
    type: 'increase' | 'decrease' | 'neutral'
  }
  icon?: ReactNode
  color?: 'blue' | 'green' | 'yellow' | 'red'
  onClick?: () => void
}

export function MobileStatCard({
  title,
  value,
  unit,
  change,
  icon,
  color = 'blue',
  onClick
}: MobileStatCardProps) {
  const { isMobile } = useMobileClasses()

  const colorClasses = {
    blue: 'text-electric-blue',
    green: 'text-success',
    yellow: 'text-warning',
    red: 'text-danger'
  }

  const changeColorClasses = {
    increase: 'text-success',
    decrease: 'text-danger',
    neutral: 'text-foreground/70'
  }

  return (
    <MobileCard onClick={onClick} variant="compact">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className={`text-foreground/70 ${isMobile ? 'mobile-text-sm' : 'text-sm'}`}>
            {title}
          </p>
          <div className="flex items-baseline space-x-1 mt-1">
            <span className={`font-bold ${colorClasses[color]} ${
              isMobile ? 'mobile-text-xl' : 'text-2xl'
            }`}>
              {value}
            </span>
            {unit && (
              <span className={`text-foreground/70 ${
                isMobile ? 'mobile-text-sm' : 'text-sm'
              }`}>
                {unit}
              </span>
            )}
          </div>
          {change && (
            <div className={`flex items-center space-x-1 mt-1 ${
              isMobile ? 'mobile-text-sm' : 'text-sm'
            }`}>
              <span className={changeColorClasses[change.type]}>
                {change.type === 'increase' ? '+' : change.type === 'decrease' ? '-' : ''}
                {Math.abs(change.value)}%
              </span>
            </div>
          )}
        </div>
        
        {icon && (
          <div className={`text-${color === 'blue' ? 'electric-blue' : color} opacity-80`}>
            {icon}
          </div>
        )}
      </div>
    </MobileCard>
  )
}

// 移动端列表卡片
interface MobileListCardProps {
  items: Array<{
    id: string
    title: string
    subtitle?: string
    value?: string
    status?: 'active' | 'inactive' | 'warning' | 'error'
    icon?: ReactNode
    onClick?: () => void
  }>
  title?: string
  showDividers?: boolean
}

export function MobileListCard({ items, title, showDividers = true }: MobileListCardProps) {
  const { isMobile } = useMobileClasses()

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active':
        return 'text-success'
      case 'warning':
        return 'text-warning'
      case 'error':
        return 'text-danger'
      default:
        return 'text-foreground/70'
    }
  }

  return (
    <MobileCard title={title} variant="default">
      <div className="space-y-0">
        {items.map((item, index) => (
          <div key={item.id}>
            <div
              className={`flex items-center justify-between py-3 ${
                item.onClick ? 'cursor-pointer hover:bg-background-tertiary rounded-lg px-2 -mx-2' : ''
              }`}
              onClick={item.onClick}
            >
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                {item.icon && (
                  <div className="flex-shrink-0 text-electric-blue">
                    {item.icon}
                  </div>
                )}
                
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-foreground truncate ${
                    isMobile ? 'mobile-text-base' : 'text-base'
                  }`}>
                    {item.title}
                  </p>
                  {item.subtitle && (
                    <p className={`text-foreground/70 truncate ${
                      isMobile ? 'mobile-text-sm' : 'text-sm'
                    }`}>
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2 flex-shrink-0">
                {item.value && (
                  <span className={`font-medium ${getStatusColor(item.status)} ${
                    isMobile ? 'mobile-text-base' : 'text-base'
                  }`}>
                    {item.value}
                  </span>
                )}
                
                {item.onClick && (
                  <ChevronRight className="w-4 h-4 text-foreground/50" />
                )}
              </div>
            </div>
            
            {showDividers && index < items.length - 1 && (
              <div className="border-b border-electric-blue/20" />
            )}
          </div>
        ))}
      </div>
    </MobileCard>
  )
}
