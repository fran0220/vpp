'use client'

import React from 'react'
import { cn } from '@/lib/utils'

interface LoadingStateProps {
  message?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'spinner' | 'dots' | 'pulse' | 'skeleton'
  className?: string
  fullPage?: boolean
}

export default function LoadingState({
  message = "加载中...",
  size = 'md',
  variant = 'spinner',
  className = '',
  fullPage = false
}: LoadingStateProps) {
  const sizeConfigs = {
    sm: {
      spinner: 'w-6 h-6',
      text: 'text-body-small',
      container: 'py-spacing-lg'
    },
    md: {
      spinner: 'w-12 h-12',
      text: 'text-body',
      container: 'py-spacing-2xl'
    },
    lg: {
      spinner: 'w-16 h-16',
      text: 'text-body-large',
      container: 'py-spacing-3xl'
    }
  }

  const config = sizeConfigs[size]

  const renderLoadingElement = () => {
    switch (variant) {
      case 'dots':
        return (
          <div className="loading-dots">
            <div className="loading-dot"></div>
            <div className="loading-dot" style={{ animationDelay: '0.1s' }}></div>
            <div className="loading-dot" style={{ animationDelay: '0.2s' }}></div>
          </div>
        )
      
      case 'pulse':
        return (
          <div className={cn(
            "bg-electric-cyan/20 rounded-full animate-pulse",
            config.spinner
          )}></div>
        )
      
      case 'skeleton':
        return (
          <div className="space-y-3 w-full max-w-md">
            <div className="h-4 bg-background-tertiary rounded animate-pulse"></div>
            <div className="h-4 bg-background-tertiary rounded animate-pulse w-5/6"></div>
            <div className="h-4 bg-background-tertiary rounded animate-pulse w-4/6"></div>
          </div>
        )
      
      case 'spinner':
      default:
        return (
          <div className="relative">
            <div className={cn("loading-spinner", config.spinner, "scale-150")}></div>
            <div className="absolute inset-0 rounded-full bg-electric-cyan/20 animate-pulse"></div>
          </div>
        )
    }
  }

  const content = (
    <div className={cn(
      "flex-col-center text-center",
      config.container,
      className
    )}>
      {renderLoadingElement()}
      {message && (
        <p className={cn(
          "mt-spacing-lg text-foreground-secondary font-medium",
          config.text
        )}>
          {message}
        </p>
      )}
    </div>
  )

  if (fullPage) {
    return (
      <div className="page-container flex-center">
        {content}
      </div>
    )
  }

  return content
}