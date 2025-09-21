'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Suspense } from 'react'

const errorMessages: Record<string, string> = {
  Configuration: '服务器配置错误',
  AccessDenied: '访问被拒绝',
  Verification: '验证失败',
  Default: '认证过程中发生错误'
}

function AuthErrorContent() {
  const searchParams = useSearchParams()
  const error = searchParams.get('error')
  
  const errorMessage = error ? errorMessages[error] || errorMessages.Default : errorMessages.Default

  return (
    <div className="page-container flex-center container-section">
      <div className="container-narrow">
        <div className="text-center">
          <div className="mx-auto w-16 h-16 danger-gradient rounded-full flex-center mb-spacing-lg">
            <span className="text-background text-2xl">❌</span>
          </div>
          <h2 className="text-heading-2 text-foreground mb-spacing-sm">
            认证失败
          </h2>
          <p className="text-body text-foreground-muted">
            {errorMessage}
          </p>
        </div>

        <div className="card-electric rounded-lg p-spacing-xl text-center mt-spacing-xl">
          <div className="page-section">
            <p className="text-body text-foreground-secondary">
              请检查您的登录信息或联系系统管理员。
            </p>
            
            <div className="form-actions-center mt-spacing-lg">
              <Link
                href="/auth/signin"
                className="btn-electric button-md rounded-md font-medium responsive-w-full"
              >
                重新登录
              </Link>
              
              <Link
                href="/landing"
                className="btn-ghost-electric button-md rounded-md font-medium responsive-w-full"
              >
                返回首页
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AuthErrorContent />
    </Suspense>
  )
}
