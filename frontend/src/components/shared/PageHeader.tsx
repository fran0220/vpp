'use client'

import React from 'react'

// PageHeader 已废弃：为保持兼容，只在提供 actions 时渲染右侧动作区；忽略标题/副标题/图标
interface PageHeaderProps {
  title?: string
  subtitle?: string
  icon?: unknown // 已忽略，仅为兼容
  actions?: React.ReactNode
  showDivider?: boolean
  className?: string
}

export default function PageHeader(_props: PageHeaderProps) {
  return null
}
