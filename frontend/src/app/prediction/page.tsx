'use client'

import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import PricePredictionSystem from '@/components/prediction/PricePredictionSystem'
// import { Brain } from 'lucide-react'

export default function PricePredictionPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 顶部工具条占位（无操作时可省略） */}

          <div className="page-section">
            <div className="fade-in-up" style={{animationDelay: '0.1s'}}>
            <PricePredictionSystem />
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
