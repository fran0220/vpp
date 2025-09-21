'use client'

import { useState } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
// // import { AdminOnly } from '@/components/auth/PermissionGate' // Unused import
import { useAppStore } from '@/store/appStore'
import { useUserStore } from '@/store/userStore'
// import { Settings } from 'lucide-react'

export default function SystemSettingsPage() {
  const { theme, setTheme, language, setLanguage, settings, updateSettings } = useAppStore()
  const { user, updatePreferences } = useUserStore()
  
  const [activeTab, setActiveTab] = useState<'general' | 'notifications' | 'security' | 'advanced'>('general')
  const [localSettings, setLocalSettings] = useState(settings)
  const [hasChanges, setHasChanges] = useState(false)

  const tabs = [
    { id: 'general', name: '常规设置', icon: '⚙️' },
    { id: 'notifications', name: '通知设置', icon: '🔔' },
    { id: 'security', name: '安全设置', icon: '🔒' },
    { id: 'advanced', name: '高级设置', icon: '🔧' }
  ]

  const handleSettingChange = (key: string, value: unknown) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }))
    setHasChanges(true)
  }

  const handleSave = () => {
    updateSettings(localSettings)
    if (user) {
      updatePreferences({
        theme,
        language,
        notifications: localSettings.notifications,
        autoRefresh: localSettings.autoRefresh,
        refreshInterval: localSettings.refreshInterval
      })
    }
    setHasChanges(false)
    alert('设置已保存')
  }

  const handleReset = () => {
    setLocalSettings(settings)
    setHasChanges(false)
  }

  return (
    <ProtectedRoute requiredRole="admin">
      <Layout>
        <div className="page-content">
          {/* 顶部工具条占位（无操作时可省略） */}

          <div className="page-section">

          {/* 标签页导航 */}
          <div className="mb-spacing-lg">
            <div className="border-b border-border">
              <nav className="nav-menu-horizontal -mb-px">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as 'general' | 'notifications' | 'security' | 'advanced')}
                    className={`nav-item nav-item-content border-b-2 text-body-small font-medium ${
                      activeTab === tab.id
                        ? 'nav-item-active border-electric-blue text-electric-blue'
                        : 'border-transparent text-foreground-muted hover:text-foreground hover:border-border-light'
                    }`}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.name}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          <div className="card-grid card-grid-3">
            {/* 设置内容 */}
            <div className="lg:col-span-2">
              <div className="card-electric rounded-lg p-spacing-xl">
                {/* 常规设置 */}
                {activeTab === 'general' && (
                  <div className="page-section">
                    <h3 className="text-heading-3 text-foreground">常规设置</h3>
                    
                    {/* 主题设置 */}
                    <div>
                      <label className="form-label">
                        主题模式
                      </label>
                      <div className="flex space-x-4">
                        <button
                          onClick={() => setTheme('light')}
                          className={`button-md rounded-md border ${
                            theme === 'light'
                              ? 'border-electric-blue bg-electric-blue/20 text-electric-blue'
                              : 'border-border text-foreground-secondary hover:bg-background-hover'
                          }`}
                        >
                          🌞 浅色模式
                        </button>
                        <button
                          onClick={() => setTheme('dark')}
                          className={`button-md rounded-md border ${
                            theme === 'dark'
                              ? 'border-electric-blue bg-electric-blue/20 text-electric-blue'
                              : 'border-border text-foreground-secondary hover:bg-background-hover'
                          }`}
                        >
                          🌙 深色模式
                        </button>
                      </div>
                    </div>

                    {/* 语言设置 */}
                    <div>
                      <label className="form-label">
                        语言设置
                      </label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as 'zh-CN' | 'en-US')}
                        className="select-base"
                      >
                        <option value="zh-CN">简体中文</option>
                        <option value="en-US">English</option>
                      </select>
                    </div>

                    {/* 自动刷新设置 */}
                    <div>
                      <div className="flex-between">
                        <label className="form-label">
                          自动刷新数据
                        </label>
                        <input
                          type="checkbox"
                          checked={localSettings.autoRefresh}
                          onChange={(e) => handleSettingChange('autoRefresh', e.target.checked)}
                          className="rounded border-border text-electric-blue interactive-focus"
                        />
                      </div>
                      {localSettings.autoRefresh && (
                        <div className="mt-spacing-sm">
                          <label className="form-label text-body-small text-foreground-secondary">
                            刷新间隔（秒）
                          </label>
                          <input
                            type="number"
                            min="5"
                            max="300"
                            value={localSettings.refreshInterval}
                            onChange={(e) => handleSettingChange('refreshInterval', parseInt(e.target.value))}
                            className="input-sm w-32 form-input"
                          />
                        </div>
                      )}
                    </div>

                    {/* 紧凑模式 */}
                    <div className="flex-between">
                      <div>
                        <label className="form-label">
                          紧凑模式
                        </label>
                        <p className="text-caption text-foreground-muted">减少界面间距，显示更多内容</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSettings.compactMode}
                        onChange={(e) => handleSettingChange('compactMode', e.target.checked)}
                        className="rounded border-border text-electric-blue interactive-focus"
                      />
                    </div>
                  </div>
                )}

                {/* 通知设置 */}
                {activeTab === 'notifications' && (
                  <div className="page-section">
                    <h3 className="text-heading-3 text-foreground">通知设置</h3>
                    
                    <div className="flex-between">
                      <div>
                        <label className="form-label">
                          启用通知
                        </label>
                        <p className="text-caption text-foreground-muted">接收系统通知和告警</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSettings.notifications}
                        onChange={(e) => handleSettingChange('notifications', e.target.checked)}
                        className="rounded border-border text-electric-blue interactive-focus"
                      />
                    </div>

                    <div className="flex-between">
                      <div>
                        <label className="form-label">
                          声音提醒
                        </label>
                        <p className="text-caption text-foreground-muted">重要通知时播放提示音</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSettings.soundEnabled}
                        onChange={(e) => handleSettingChange('soundEnabled', e.target.checked)}
                        className="rounded border-border text-electric-blue interactive-focus"
                      />
                    </div>
                  </div>
                )}

                {/* 安全设置 */}
                {activeTab === 'security' && (
                  <div className="page-section">
                    <h3 className="text-heading-3 text-foreground">安全设置</h3>
                    
                    <div className="alert-warning">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <span className="text-status-warning">⚠️</span>
                        </div>
                        <div className="ml-3">
                          <h3 className="text-body font-medium text-status-warning">
                            安全提醒
                          </h3>
                          <div className="mt-2 text-body-small text-status-warning">
                            <p>请定期更改密码，确保账户安全。</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <button className="btn-electric button-md w-full rounded-md">
                        修改密码
                      </button>
                    </div>
                  </div>
                )}

                {/* 高级设置 */}
                {activeTab === 'advanced' && (
                  <div className="page-section">
                    <h3 className="text-heading-3 text-foreground">高级设置</h3>
                    
                    <div className="alert-critical">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <span className="text-status-error">🚨</span>
                        </div>
                        <div className="ml-3">
                          <h3 className="text-body font-medium text-status-error">
                            危险操作
                          </h3>
                          <div className="mt-2 text-body-small text-status-error">
                            <p>以下操作可能影响系统稳定性，请谨慎操作。</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="page-section">
                      <button className="btn-ghost-electric button-md w-full rounded-md">
                        清除缓存
                      </button>
                      <button className="button-md w-full rounded-md bg-status-warning text-background hover:bg-status-warning/80">
                        重置所有设置
                      </button>
                      <button className="btn-danger button-md w-full rounded-md">
                        导出系统日志
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 侧边栏信息 */}
            <div className="page-section">
              {/* 当前用户信息 */}
              <div className="card-electric rounded-lg p-spacing-lg">
                <h3 className="text-heading-4 text-foreground mb-4">当前用户</h3>
                <div className="page-section">
                  <div className="flex-between text-body-small">
                    <span className="text-foreground-muted">用户名:</span>
                    <span className="font-medium text-foreground">{user?.username}</span>
                  </div>
                  <div className="flex-between text-body-small">
                    <span className="text-foreground-muted">角色:</span>
                    <span className="font-medium text-foreground">{user?.role}</span>
                  </div>
                  <div className="flex-between text-body-small">
                    <span className="text-foreground-muted">权限:</span>
                    <span className="font-medium text-foreground">{user?.permissions.join(', ')}</span>
                  </div>
                </div>
              </div>

              {/* 系统信息 */}
              <div className="card-electric rounded-lg p-spacing-lg">
                <h3 className="text-heading-4 text-foreground mb-4">系统信息</h3>
                <div className="page-section">
                  <div className="flex-between text-body-small">
                    <span className="text-foreground-muted">版本:</span>
                    <span className="font-medium text-foreground">v1.0.0</span>
                  </div>
                  <div className="flex-between text-body-small">
                    <span className="text-foreground-muted">构建时间:</span>
                    <span className="font-medium text-foreground">2025-01-22</span>
                  </div>
                  <div className="flex-between text-body-small">
                    <span className="text-foreground-muted">环境:</span>
                    <span className="font-medium text-foreground">开发环境</span>
                  </div>
                </div>
              </div>

              {/* 操作按钮 */}
              {hasChanges && (
                <div className="card-electric rounded-lg p-spacing-lg">
                  <div className="page-section">
                    <button
                      onClick={handleSave}
                      className="btn-electric button-md w-full rounded-md"
                    >
                      保存更改
                    </button>
                    <button
                      onClick={handleReset}
                      className="btn-ghost-electric button-md w-full rounded-md"
                    >
                      取消更改
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
