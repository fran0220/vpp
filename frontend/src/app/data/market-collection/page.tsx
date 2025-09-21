'use client'

import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import MarketDataCollection from '@/components/data/MarketDataCollection'

export default function MarketDataCollectionPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-container">
          <div className="page-content">
            {/* <div className="page-section">
              <div className="page-header">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-r from-electric-green to-electric-cyan rounded-xl flex items-center justify-center">
                  <span className="text-2xl">🌐</span>
                </div>
                <div>
                  <h1 className="page-title">
                    市场数据采集系统
                  </h1>
                  <p className="page-subtitle">
                    模拟数据爬虫 • 电价监控服务 • 数据质量验证 • 实时数据源管理
                  </p>
                </div>
              </div>
              </div>
            </div> */}
            
            <div className="page-section">
              <MarketDataCollection />
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
