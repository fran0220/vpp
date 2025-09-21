'use client'

import { useState } from 'react'

interface SystemConfig {
  dataSource: string
  updateInterval: number
  riskThresholds: {
    low: number
    medium: number
    high: number
  }
  notifications: {
    email: boolean
    sms: boolean
    push: boolean
  }
  backup: {
    enabled: boolean
    frequency: string
    retention: number
  }
}

const SystemSettings = () => {
  const [config, setConfig] = useState<SystemConfig>({
    dataSource: 'mock',
    updateInterval: 5,
    riskThresholds: {
      low: 30,
      medium: 60,
      high: 80
    },
    notifications: {
      email: true,
      sms: false,
      push: true
    },
    backup: {
      enabled: true,
      frequency: 'daily',
      retention: 30
    }
  })
  const [loading, setLoading] = useState(false)

  const dataSourceOptions = [
    { value: 'mock', label: '模拟数据' },
    { value: 'real', label: '真实数据' },
    { value: 'hybrid', label: '混合模式' }
  ]

  const backupFrequencies = [
    { value: 'hourly', label: '每小时' },
    { value: 'daily', label: '每日' },
    { value: 'weekly', label: '每周' }
  ]

  const handleSave = async () => {
    setLoading(true)
    try {
      // 模拟保存系统配置
      await new Promise(resolve => setTimeout(resolve, 1000))
      alert('系统配置保存成功！')
    } catch (_error) {
      alert('保存失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    if (confirm('确定要重置为默认配置吗？')) {
      setConfig({
        dataSource: 'mock',
        updateInterval: 5,
        riskThresholds: {
          low: 30,
          medium: 60,
          high: 80
        },
        notifications: {
          email: true,
          sms: false,
          push: true
        },
        backup: {
          enabled: true,
          frequency: 'daily',
          retention: 30
        }
      })
    }
  }

  return (
    <div className="card-electric">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-electric-blue">系统设置</h2>
        <div className="flex space-x-2">
          <button
            onClick={handleReset}
            className="btn-electric btn-electric-gray text-sm"
          >
            重置
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="btn-electric btn-electric-blue text-sm"
          >
            {loading ? '保存中...' : '保存'}
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* 数据源配置 */}
        <div>
          <h3 className="text-md font-medium text-electric-blue mb-4">数据源配置</h3>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                数据源类型
              </label>
              <select
                value={config.dataSource}
                onChange={(e) => setConfig({ ...config, dataSource: e.target.value })}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
              >
                {dataSourceOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                数据更新间隔 (秒)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={config.updateInterval}
                onChange={(e) => setConfig({ ...config, updateInterval: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
              />
            </div>
          </div>
        </div>

        {/* 风险阈值配置 */}
        <div className="pt-6 border-t border-electric-blue/30">
          <h3 className="text-md font-medium text-electric-blue mb-4">风险阈值配置</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                低风险阈值 (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={config.riskThresholds.low}
                onChange={(e) => setConfig({
                  ...config,
                  riskThresholds: { ...config.riskThresholds, low: Number(e.target.value) }
                })}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                中风险阈值 (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={config.riskThresholds.medium}
                onChange={(e) => setConfig({
                  ...config,
                  riskThresholds: { ...config.riskThresholds, medium: Number(e.target.value) }
                })}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                高风险阈值 (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={config.riskThresholds.high}
                onChange={(e) => setConfig({
                  ...config,
                  riskThresholds: { ...config.riskThresholds, high: Number(e.target.value) }
                })}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
              />
            </div>
          </div>
        </div>

        {/* 通知设置 */}
        <div className="pt-6 border-t border-electric-blue/30">
          <h3 className="text-md font-medium text-electric-blue mb-4">通知设置</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-electric-blue">
                邮件通知
              </label>
              <input
                type="checkbox"
                checked={config.notifications.email}
                onChange={(e) => setConfig({
                  ...config,
                  notifications: { ...config.notifications, email: e.target.checked }
                })}
                className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-electric-blue">
                短信通知
              </label>
              <input
                type="checkbox"
                checked={config.notifications.sms}
                onChange={(e) => setConfig({
                  ...config,
                  notifications: { ...config.notifications, sms: e.target.checked }
                })}
                className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-electric-blue">
                推送通知
              </label>
              <input
                type="checkbox"
                checked={config.notifications.push}
                onChange={(e) => setConfig({
                  ...config,
                  notifications: { ...config.notifications, push: e.target.checked }
                })}
                className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan"
              />
            </div>
          </div>
        </div>

        {/* 备份设置 */}
        <div className="pt-6 border-t border-electric-blue/30">
          <h3 className="text-md font-medium text-electric-blue mb-4">备份设置</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-electric-blue">
                启用自动备份
              </label>
              <input
                type="checkbox"
                checked={config.backup.enabled}
                onChange={(e) => setConfig({
                  ...config,
                  backup: { ...config.backup, enabled: e.target.checked }
                })}
                className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan"
              />
            </div>

            {config.backup.enabled && (
              <>
                <div>
                  <label className="block text-sm font-medium text-electric-blue mb-2">
                    备份频率
                  </label>
                  <select
                    value={config.backup.frequency}
                    onChange={(e) => setConfig({
                      ...config,
                      backup: { ...config.backup, frequency: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
                  >
                    {backupFrequencies.map((freq) => (
                      <option key={freq.value} value={freq.value}>
                        {freq.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-electric-blue mb-2">
                    保留天数
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={config.backup.retention}
                    onChange={(e) => setConfig({
                      ...config,
                      backup: { ...config.backup, retention: Number(e.target.value) }
                    })}
                    className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* 系统信息 */}
        <div className="pt-6 border-t border-electric-blue/30">
          <h3 className="text-md font-medium text-electric-blue mb-4">系统信息</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-electric-gray">系统版本</div>
              <div className="font-medium text-electric-blue">v1.0.0</div>
            </div>
            <div>
              <div className="text-electric-gray">最后更新</div>
              <div className="font-medium text-electric-blue">2025-01-21</div>
            </div>
            <div>
              <div className="text-electric-gray">运行时间</div>
              <div className="font-medium text-electric-blue">2天 3小时</div>
            </div>
            <div>
              <div className="text-electric-gray">数据库状态</div>
              <div className="font-medium text-electric-green">正常</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SystemSettings
