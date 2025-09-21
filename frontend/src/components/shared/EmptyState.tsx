'use client'

import React from 'react'
import { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
    variant?: 'electric' | 'outline' | 'ghost'
  }
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
  size = 'md'
}: EmptyStateProps) {
  const sizeConfigs = {
    sm: {
      container: 'py-spacing-xl',
      icon: 'w-12 h-12',
      iconContainer: 'p-spacing-md',
      title: 'text-heading-4',
      description: 'text-body-small',
      button: 'sm'
    },
    md: {
      container: 'py-spacing-2xl',
      icon: 'w-16 h-16',
      iconContainer: 'p-spacing-lg',
      title: 'text-heading-3',
      description: 'text-body',
      button: 'md'
    },
    lg: {
      container: 'py-spacing-3xl',
      icon: 'w-20 h-20',
      iconContainer: 'p-spacing-xl',
      title: 'text-heading-2',
      description: 'text-body-large',
      button: 'lg'
    }
  }

  const config = sizeConfigs[size]

  return (
    <div className={cn("text-center", config.container, className)}>
      {Icon && (
        <div className="relative mb-spacing-xl inline-block">
          <div className="absolute inset-0 electric-gradient opacity-20 rounded-full blur-2xl"></div>
          <div className={cn(
            "relative bg-background-tertiary/50 rounded-full inline-block",
            config.iconContainer
          )}>
            <Icon className={cn(config.icon, "text-electric-cyan")} />
          </div>
        </div>
      )}
      
      <h3 className={cn(config.title, "text-foreground mb-3")}>
        {title}
      </h3>
      
      {description && (
        <p className={cn(
          config.description,
          "text-foreground-muted mb-spacing-xl container-narrow mx-auto"
        )}>
          {description}
        </p>
      )}
      
      {action && (
        <Button
          variant={action.variant || 'electric'}
          size={config.button === 'md' ? 'default' : config.button as 'sm' | 'lg'}
          onClick={action.onClick}
          className="button-lg"
        >
          {action.label}
        </Button>
      )}
    </div>
  )
}