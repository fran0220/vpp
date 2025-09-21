'use client'

import { useAuth } from '@/components/providers/AuthProvider'
import { useRouter } from 'next/navigation'
import { useEffect, ReactNode } from 'react'
import { UserRole, hasRole, hasPermission } from '@/lib/auth'

interface ProtectedRouteProps {
  children: ReactNode
  requiredRole?: UserRole
  requiredPermission?: string
  fallback?: ReactNode
}

export default function ProtectedRoute({ 
  children, 
  requiredRole, 
  requiredPermission,
  fallback 
}: ProtectedRouteProps) {
  const { session, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return // 还在加载中

    if (!session) {
      // 未登录，重定向到登录页
      router.push('/auth/signin')
      return
    }

    // 检查角色权限
    if (requiredRole && !hasRole(session.user, requiredRole)) {
      router.push('/auth/error?error=AccessDenied')
      return
    }

    // 检查具体权限
    if (requiredPermission && !hasPermission(session.user, requiredPermission)) {
      router.push('/auth/error?error=AccessDenied')
      return
    }
  }, [session, loading, router, requiredRole, requiredPermission])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-electric-blue rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-background text-2xl">⚡</span>
          </div>
          <p className="text-foreground-muted">正在验证身份...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return fallback || null
  }

  // 检查权限
  if (requiredRole && !hasRole(session.user, requiredRole)) {
    return fallback || (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-status-error rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-background text-2xl">🚫</span>
          </div>
          <h2 className="text-heading-4 text-foreground mb-spacing-xs">访问被拒绝</h2>
          <p className="text-foreground-muted">您没有访问此页面的权限</p>
        </div>
      </div>
    )
  }

  if (requiredPermission && !hasPermission(session.user, requiredPermission)) {
    return fallback || (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-status-error rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-background text-2xl">🚫</span>
          </div>
          <h2 className="text-heading-4 text-foreground mb-spacing-xs">权限不足</h2>
          <p className="text-foreground-muted">您没有执行此操作的权限</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
