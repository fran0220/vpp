'use client'

import Layout from '@/components/layout/Layout'
import PageHeader from '@/components/shared/PageHeader'
import SystemSettings from '@/components/settings/SystemSettings'
import UserProfile from '@/components/settings/UserProfile'
import { Settings } from 'lucide-react'

export default function SettingsPage() {
  return (
    <Layout>
      <div className="page-content">
        <div className="page-section">
          <PageHeader 
            title="系统设置"
            subtitle="管理系统配置和用户偏好设置"
            icon={Settings}
          />
        </div>

        <div className="page-section">
          <div className="card-grid card-grid-2 fade-in-up" style={{animationDelay: '0.1s'}}>
          {/* 用户配置 */}
          <UserProfile />

          {/* 系统设置 */}
          <SystemSettings />
          </div>
        </div>
      </div>
    </Layout>
  )
}
