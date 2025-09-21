'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const LoginPage = () => {
  const router = useRouter()
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    rememberMe: false
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const demoAccounts = [
    { username: 'admin', password: 'password', role: '系统管理员' },
    { username: 'trader', password: 'password', role: '交易员' },
    { username: 'viewer', password: 'password', role: '观察员' }
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // 模拟登录验证
      const account = demoAccounts.find(
        acc => acc.username === formData.username && acc.password === formData.password
      )

      if (account) {
        // 模拟登录成功
        localStorage.setItem('user', JSON.stringify({
          username: account.username,
          role: account.role,
          loginTime: new Date().toISOString()
        }))
        
        // 跳转到仪表盘
        router.push('/dashboard')
      } else {
        setError('用户名或密码错误')
      }
    } catch (_err) {
      setError('登录失败，请重试')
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

  return (
    <div className="page-container flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-r from-electric-blue to-electric-cyan rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-background text-3xl">⚡</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            浙江省电力交易辅助系统
          </h1>
          <p className="text-foreground-secondary">请登录您的账户</p>
        </div>

        {/* Login Form */}
        <div className="bg-background-card rounded-2xl shadow-electric-xl border border-border p-8">
          <form onSubmit={handleSubmit} className="form-container">
            {error && (
              <div className="alert alert-error">
                <div className="flex items-center">
                  <span className="text-status-error mr-2">⚠️</span>
                  <span className="text-status-error text-sm">{error}</span>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">
                用户名
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="请输入用户名"
                className="input-base"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                密码
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="请输入密码"
                className="input-base"
                required
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.rememberMe}
                  onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                  className="checkbox-base"
                />
                <span className="ml-2 text-sm text-foreground-secondary">记住我</span>
              </label>
              <a href="#" className="link-primary text-sm">
                忘记密码？
              </a>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-electric py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? '登录中...' : '登录'}
            </button>
          </form>

          {/* Demo Accounts */}
          <div className="mt-8 pt-6 border-t border-border">
            <h3 className="text-sm font-medium text-foreground mb-4 text-center">
              演示账户
            </h3>
            <div className="space-y-2">
              {demoAccounts.map((account, index) => (
                <button
                  key={index}
                  onClick={() => handleDemoLogin(account)}
                  className="w-full text-left p-3 border border-border rounded-lg hover:bg-background-hover transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-foreground">{account.username}</div>
                      <div className="text-sm text-foreground-secondary">{account.role}</div>
                    </div>
                    <div className="text-xs text-foreground-muted">点击填入</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Back to Landing */}
          <div className="mt-6 text-center">
            <Link
              href="/landing"
              className="link-secondary text-sm"
            >
              ← 返回主页
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-sm text-foreground-muted">
            &copy; 2025 浙江省电力交易辅助系统. 保留所有权利.
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
