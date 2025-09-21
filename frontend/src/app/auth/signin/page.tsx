'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useNotificationStore } from '@/store/notificationStore'
import { useAuth } from '@/components/providers/AuthProvider'

const demoAccounts = [
  { username: 'admin', password: 'admin123', role: '管理员', description: '拥有所有权限' },
  { username: 'trader', password: 'trader123', role: '交易员', description: '可进行交易操作' },
  { username: 'observer', password: 'observer123', role: '观察员', description: '只能查看数据' }
]

function SignInForm() {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    rememberMe: false
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const { error: notifyError, success: notifySuccess } = useNotificationStore()
  const { session, signIn } = useAuth()
  
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard'

  useEffect(() => {
    if (session?.user) {
      router.push(callbackUrl)
    }
  }, [router, callbackUrl, session])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const ok = await signIn({ username: formData.username, password: formData.password })

      if (!ok) {
        setError('用户名或密码错误')
        notifyError('登录失败', '用户名或密码错误，请重试')
      } else {
        notifySuccess('登录成功', '欢迎回到电力交易系统')
        router.push(callbackUrl)
      }
    } catch (_err) {
      setError('登录失败，请重试')
      notifyError('登录失败', '网络错误，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = (account: typeof demoAccounts[0]) => {
    setFormData({
      username: account.username,
      password: account.password,
      rememberMe: false
    })
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  return (
    <div className="page-container flex-center container-section">
      <div className="container-narrow">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto w-16 h-16 electric-gradient rounded-full flex-center electric-glow">
            <span className="text-background text-2xl font-bold">⚡</span>
          </div>
          <h2 className="text-heading-2 text-foreground mt-spacing-lg">
            浙江省电力交易辅助系统
          </h2>
          <p className="text-body-small text-foreground-secondary mt-spacing-sm">
            请登录您的账户
          </p>
        </div>

        {/* Login Form */}
        <div className="card-glow rounded-lg p-spacing-xl mt-spacing-xl">
          <form className="page-section" onSubmit={handleSubmit}>
            {error && (
              <div className="alert-critical">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="username" className="form-label">
                用户名
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={formData.username}
                onChange={handleInputChange}
                className="form-input"
                placeholder="请输入用户名"
              />
            </div>

            <div>
              <label htmlFor="password" className="form-label">
                密码
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleInputChange}
                className="form-input"
                placeholder="请输入密码"
              />
            </div>

            <div className="flex-between">
              <div className="nav-item-content">
                <input
                  id="rememberMe"
                  name="rememberMe"
                  type="checkbox"
                  checked={formData.rememberMe}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-electric-blue interactive-focus border-border rounded"
                />
                <label htmlFor="rememberMe" className="text-body-small text-foreground">
                  记住我
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-electric button-md w-full rounded-md font-medium disabled-element"
            >
              {loading ? '登录中...' : '登录'}
            </button>
          </form>

          {/* Demo Accounts */}
          <div className="mt-spacing-xl">
            <div className="relative">
              <div className="absolute inset-0 flex-center">
                <div className="separator-electric w-full" />
              </div>
              <div className="relative flex-center">
                <span className="px-2 bg-background-card text-body-small text-foreground-muted">演示账户</span>
              </div>
            </div>

            <div className="mt-spacing-lg page-section">
              {demoAccounts.map((account, index) => (
                <button
                  key={index}
                  onClick={() => handleDemoLogin(account)}
                  className="w-full text-left card-electric p-spacing-md rounded-md interactive-hover transition-normal"
                >
                  <div className="flex-between">
                    <div>
                      <div className="text-body font-medium text-foreground">{account.role}</div>
                      <div className="text-body-small text-foreground-muted">{account.description}</div>
                    </div>
                    <div className="text-caption text-foreground-muted">
                      {account.username}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-caption text-foreground-muted mt-spacing-xl">
          <p>© 2025 浙江省电力交易辅助系统. All rights reserved.</p>
        </div>
      </div>
    </div>
  )
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SignInForm />
    </Suspense>
  )
}
