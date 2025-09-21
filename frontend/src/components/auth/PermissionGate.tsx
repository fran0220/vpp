'use client'

import { useAuth } from '@/components/providers/AuthProvider'
import { ReactNode } from 'react'
import { UserRole, hasRole, hasPermission } from '@/lib/auth'

interface PermissionGateProps {
  children: ReactNode
  requiredRole?: UserRole
  requiredPermission?: string
  fallback?: ReactNode
  showFallback?: boolean
}

/**
 * 权限门组件 - 根据用户权限显示或隐藏内容
 */
export default function PermissionGate({ 
  children, 
  requiredRole, 
  requiredPermission,
  fallback,
  showFallback = false
}: PermissionGateProps) {
  const { session } = useAuth()

  // 如果没有登录，不显示内容
  if (!session?.user) {
    return showFallback ? (fallback || null) : null
  }

  // 检查角色权限
  if (requiredRole && !hasRole(session.user, requiredRole)) {
    return showFallback ? (fallback || (
      <div className="text-foreground-muted text-sm">
        权限不足：需要 {requiredRole} 角色
      </div>
    )) : null
  }

  // 检查具体权限
  if (requiredPermission && !hasPermission(session.user, requiredPermission)) {
    return showFallback ? (fallback || (
      <div className="text-foreground-muted text-sm">
        权限不足：需要 {requiredPermission} 权限
      </div>
    )) : null
  }

  return <>{children}</>
}

/**
 * 管理员专用组件
 */
export function AdminOnly({ children, fallback, showFallback = false }: Omit<PermissionGateProps, 'requiredRole'>) {
  return (
    <PermissionGate requiredRole="admin" fallback={fallback} showFallback={showFallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * 交易员及以上权限组件
 */
export function TraderOnly({ children, fallback, showFallback = false }: Omit<PermissionGateProps, 'requiredRole'>) {
  return (
    <PermissionGate requiredPermission="write" fallback={fallback} showFallback={showFallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * 写权限组件
 */
export function WritePermission({ children, fallback, showFallback = false }: Omit<PermissionGateProps, 'requiredPermission'>) {
  return (
    <PermissionGate requiredPermission="write" fallback={fallback} showFallback={showFallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * 删除权限组件
 */
export function DeletePermission({ children, fallback, showFallback = false }: Omit<PermissionGateProps, 'requiredPermission'>) {
  return (
    <PermissionGate requiredPermission="delete" fallback={fallback} showFallback={showFallback}>
      {children}
    </PermissionGate>
  )
}
