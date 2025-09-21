'use client'

import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import SystemMonitoring from '@/components/system/SystemMonitoring'
// import { Activity } from 'lucide-react'

export default function SystemMonitoringPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 顶部工具条占位（无操作时可省略） */}
          
          <div className="page-section">
            <SystemMonitoring />
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
