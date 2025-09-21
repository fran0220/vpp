'use client'

import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import IntelligentReportSystem from '@/components/reports/IntelligentReportSystem'

export default function IntelligentReportPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* <div className="page-section">
            <div className="page-header">
              <div className="flex-start">
                <div className="w-12 h-12 power-gradient rounded-xl flex-center">
                  <span className="text-2xl">📊</span>
                </div>
                <div>
                  <h1 className="page-title text-gradient-electric">
                    智能报表系统
                  </h1>
                  <p className="page-subtitle">
                    运营报告自动生成 • 收益分析报告 • 合规性报告 • 多格式导出
                  </p>
                </div>
              </div>
            </div>
          </div> */}
          
          <div className="page-section">
            <IntelligentReportSystem />
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
