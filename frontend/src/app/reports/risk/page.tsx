'use client'

import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import AdvancedRiskManagement from '@/components/risk/AdvancedRiskManagement'

export default function RiskReportPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="page-section">
            <div className="page-header">
              <div className="flex-start">
                <div className="w-12 h-12 bg-electric-red rounded-xl flex-center shadow-glow">
                  <span className="text-2xl">⚡</span>
                </div>
                <div>
                  <h1 className="page-title text-gradient-electric">
                    高级风险管理系统
                  </h1>
                  <p className="page-subtitle">
                    VaR计算引擎 • 实时风险监控 • 压力测试 • 风险敞口分析
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="page-section">
            <AdvancedRiskManagement />
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
