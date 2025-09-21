'use client'

import React from 'react'
import { cn } from '@/lib/utils'

interface Tab {
  id: string
  label: string
  icon?: React.ComponentType<{ className?: string }>
}

interface CustomTabsProps {
  tabs: Tab[]
  activeTab: string
  onTabChange: (tabId: string) => void
  className?: string
}

export function CustomTabs({ tabs, activeTab, onTabChange, className }: CustomTabsProps) {
  return (
    <div className={cn("w-full", className)}>
      <div className="inline-flex h-12 items-center justify-center rounded-xl bg-background-tertiary p-1 text-foreground-muted border border-border">
        {tabs.map((tab) => {
          const IconComponent = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium ring-offset-background transition-all",
                "focus-ring",
                "disabled:pointer-events-none disabled:opacity-50",
                "hover:text-electric-cyan hover:bg-background-hover",
                activeTab === tab.id && "bg-gradient-to-r from-electric-cyan to-electric-blue text-background shadow-electric-sm"
              )}
            >
              {IconComponent && <IconComponent className="w-4 h-4 mr-2" />}
              {tab.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
