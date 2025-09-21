'use client'

import { useState } from 'react'
// useEffect unused import

interface UserInfo {
  username: string
  email: string
  fullName: string
  role: string
  avatar?: string
  preferences: {
    language: string
    timezone: string
    theme: string
    notifications: boolean
  }
}

const UserProfile = () => {
  const [userInfo, setUserInfo] = useState<UserInfo>({
    username: 'admin',
    email: 'admin@powertrading.com',
    fullName: '系统管理员',
    role: 'admin',
    preferences: {
      language: 'zh-CN',
      timezone: 'Asia/Shanghai',
      theme: 'light',
      notifications: true
    }
  })
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)

  const languages = [
    { value: 'zh-CN', label: '简体中文' },
    { value: 'en-US', label: 'English' }
  ]

  const timezones = [
    { value: 'Asia/Shanghai', label: '北京时间 (UTC+8)' },
    { value: 'UTC', label: '协调世界时 (UTC)' }
  ]

  const themes = [
    { value: 'light', label: '浅色主题' },
    { value: 'dark', label: '深色主题' },
    { value: 'auto', label: '跟随系统' }
  ]

  const handleSave = async () => {
    setLoading(true)
    try {
      // 模拟保存用户信息
      await new Promise(resolve => setTimeout(resolve, 1000))
      setIsEditing(false)
      alert('用户信息保存成功！')
    } catch (_error) {
      alert('保存失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setIsEditing(false)
    // 这里可以重置表单数据
  }

  return (
    <div className="card-electric">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-electric-blue">用户配置</h2>
        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="text-electric-cyan hover:text-electric-blue text-sm interactive-hover"
          >
            ✏️ 编辑
          </button>
        ) : (
          <div className="flex space-x-2">
            <button
              onClick={handleSave}
              disabled={loading}
              className="btn-electric btn-electric-blue text-sm"
            >
              {loading ? '保存中...' : '保存'}
            </button>
            <button
              onClick={handleCancel}
              className="btn-electric btn-electric-gray text-sm"
            >
              取消
            </button>
          </div>
        )}
      </div>

      <div className="space-y-6">
        {/* 用户头像和基本信息 */}
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-electric-blue/20 rounded-full flex items-center justify-center border border-electric-blue/30">
            <span className="text-electric-blue text-xl font-medium">
              {userInfo.fullName.charAt(0)}
            </span>
          </div>
          <div>
            <h3 className="text-lg font-medium text-electric-blue">{userInfo.fullName}</h3>
            <p className="text-sm text-electric-gray">@{userInfo.username}</p>
            <p className="text-sm text-electric-gray">{userInfo.email}</p>
          </div>
        </div>

        {/* 基本信息 */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-sm font-medium text-electric-blue mb-2">
              用户名
            </label>
            <input
              type="text"
              value={userInfo.username}
              onChange={(e) => setUserInfo({ ...userInfo, username: e.target.value })}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan disabled:bg-electric-dark/5 disabled:text-electric-gray"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-electric-blue mb-2">
              邮箱地址
            </label>
            <input
              type="email"
              value={userInfo.email}
              onChange={(e) => setUserInfo({ ...userInfo, email: e.target.value })}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan disabled:bg-electric-dark/5 disabled:text-electric-gray"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-electric-blue mb-2">
              姓名
            </label>
            <input
              type="text"
              value={userInfo.fullName}
              onChange={(e) => setUserInfo({ ...userInfo, fullName: e.target.value })}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan disabled:bg-electric-dark/5 disabled:text-electric-gray"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-electric-blue mb-2">
              角色
            </label>
            <input
              type="text"
              value={userInfo.role === 'admin' ? '系统管理员' : userInfo.role === 'trader' ? '交易员' : '观察员'}
              disabled
              className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/5 text-electric-gray"
            />
          </div>
        </div>

        {/* 偏好设置 */}
        <div className="pt-6 border-t border-electric-blue/30">
          <h3 className="text-md font-medium text-electric-blue mb-4">偏好设置</h3>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                语言
              </label>
              <select
                value={userInfo.preferences.language}
                onChange={(e) => setUserInfo({
                  ...userInfo,
                  preferences: { ...userInfo.preferences, language: e.target.value }
                })}
                disabled={!isEditing}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan disabled:bg-electric-dark/5 disabled:text-electric-gray"
              >
                {languages.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                时区
              </label>
              <select
                value={userInfo.preferences.timezone}
                onChange={(e) => setUserInfo({
                  ...userInfo,
                  preferences: { ...userInfo.preferences, timezone: e.target.value }
                })}
                disabled={!isEditing}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan disabled:bg-electric-dark/5 disabled:text-electric-gray"
              >
                {timezones.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-electric-blue mb-2">
                主题
              </label>
              <select
                value={userInfo.preferences.theme}
                onChange={(e) => setUserInfo({
                  ...userInfo,
                  preferences: { ...userInfo.preferences, theme: e.target.value }
                })}
                disabled={!isEditing}
                className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan disabled:bg-electric-dark/5 disabled:text-electric-gray"
              >
                {themes.map((theme) => (
                  <option key={theme.value} value={theme.value}>
                    {theme.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-electric-blue">
                接收通知
              </label>
              <input
                type="checkbox"
                checked={userInfo.preferences.notifications}
                onChange={(e) => setUserInfo({
                  ...userInfo,
                  preferences: { ...userInfo.preferences, notifications: e.target.checked }
                })}
                disabled={!isEditing}
                className="rounded border-electric-blue/30 text-electric-cyan focus:ring-electric-cyan disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        {/* 安全设置 */}
        <div className="pt-6 border-t border-electric-blue/30">
          <h3 className="text-md font-medium text-electric-blue mb-4">安全设置</h3>
          <div className="space-y-3">
            <button className="w-full text-left p-3 border border-electric-blue/30 rounded-lg hover:bg-electric-dark/10 transition-colors interactive-hover">
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-medium text-electric-blue">修改密码</div>
                  <div className="text-sm text-electric-gray">更新您的登录密码</div>
                </div>
                <span className="text-electric-cyan">→</span>
              </div>
            </button>

            <button className="w-full text-left p-3 border border-electric-blue/30 rounded-lg hover:bg-electric-dark/10 transition-colors interactive-hover">
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-medium text-electric-blue">登录历史</div>
                  <div className="text-sm text-electric-gray">查看最近的登录记录</div>
                </div>
                <span className="text-electric-cyan">→</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UserProfile
