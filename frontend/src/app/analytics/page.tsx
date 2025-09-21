'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import {
  InteractiveChart,
  RealtimeChart,
  MultiDimensionalChart
  // PriceTrendChart // Unused import
} from '@/components/charts'
// import { BarChart3 } from 'lucide-react'

// 定义数据类型
interface DataPoint {
  timestamp: string
  value: number
  category?: string
}

interface RealtimeDataPoint {
  timestamp: string
  value: number
  status?: 'normal' | 'warning' | 'critical'
}

interface MultiDimensionalData {
  name: string
  dimensions: Record<string, number>
  category?: string
}

export default function AnalyticsPage() {
  const [interactiveData, setInteractiveData] = useState<DataPoint[]>([])
  const [realtimeData, setRealtimeData] = useState<RealtimeDataPoint[]>([])
  const [multiDimData, setMultiDimData] = useState<MultiDimensionalData[]>([])

  // 生成交互式图表数据
  useEffect(() => {
    const generateInteractiveData = (): DataPoint[] => {
      const data: DataPoint[] = []
      const now = new Date()
      for (let i = 0; i < 100; i++) {
        const time = new Date(now.getTime() - (100 - i) * 60 * 60 * 1000)
        data.push({
          timestamp: time.toISOString(),
          value: 800 + Math.sin(i * 0.1) * 200 + Math.random() * 100,
          category: i % 3 === 0 ? 'A' : i % 3 === 1 ? 'B' : 'C'
        })
      }
      return data
    }

    setInteractiveData(generateInteractiveData())
  }, [])

  // 生成实时数据
  useEffect(() => {
    const generateRealtimeData = (): RealtimeDataPoint[] => {
      const data: RealtimeDataPoint[] = []
      const now = new Date()
      for (let i = 0; i < 30; i++) {
        const time = new Date(now.getTime() - (30 - i) * 1000)
        const value = 50 + Math.sin(i * 0.2) * 30 + Math.random() * 20
        data.push({
          timestamp: time.toISOString(),
          value,
          status: value > 90 ? 'critical' : value > 70 ? 'warning' : 'normal'
        })
      }
      return data
    }

    setRealtimeData(generateRealtimeData())

    // 模拟实时数据更新
    const interval = setInterval(() => {
      setRealtimeData(prev => {
        const value = 50 + Math.sin(Date.now() * 0.001) * 30 + Math.random() * 20
        const newPoint: RealtimeDataPoint = {
          timestamp: new Date().toISOString(),
          value,
          status: value > 90 ? 'critical' : value > 70 ? 'warning' : 'normal'
        }
        return [...prev.slice(-29), newPoint]
      })
    }, 2000)

    return () => clearInterval(interval)
  }, [])

  // 生成多维数据
  useEffect(() => {
    const generateMultiDimData = (): MultiDimensionalData[] => {
      const units = ['机组A', '机组B', '机组C', '机组D', '机组E']
      return units.map(unit => ({
        name: unit,
        dimensions: {
          '效率': 80 + Math.random() * 20,
          '出力': 200 + Math.random() * 100,
          '可靠性': 85 + Math.random() * 15,
          '成本': 300 + Math.random() * 200,
          '环保指标': 70 + Math.random() * 30
        },
        category: unit.includes('A') || unit.includes('B') ? '火电' : '水电'
      }))
    }

    setMultiDimData(generateMultiDimData())
  }, [])

  const handleDataSelect = (selectedData: DataPoint[]) => {
    console.log('Selected data:', selectedData)
  }

  const handleThresholdExceeded = (type: 'warning' | 'critical', value: number) => {
    console.log(`Threshold exceeded: ${type}, value: ${value}`)
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          {/* 顶部工具条占位（无操作时可省略） */}

          {/* 交互式图表 */}
          <div className="page-section">
            <div className="chart-grid chart-grid-2 fade-in-up" style={{animationDelay: '0.1s'}}>
              <InteractiveChart
                data={interactiveData}
                title="交互式价格分析"
                type="line"
                enableZoom={true}
                enableBrush={true}
                enableDataZoom={true}
                onDataSelect={handleDataSelect}
              />
              
              <InteractiveChart
                data={interactiveData}
                title="交易量柱状图"
                type="bar"
                enableZoom={true}
                enableDataZoom={true}
              />
            </div>
          </div>

          {/* 实时监控图表 */}
          <div className="page-section">
            <div className="chart-grid chart-grid-2 fade-in-up" style={{animationDelay: '0.2s'}}>
              <RealtimeChart
                data={realtimeData}
                title="实时系统负载监控"
                maxDataPoints={50}
                updateInterval={2000}
                showThresholds={true}
                warningThreshold={70}
                criticalThreshold={90}
                onThresholdExceeded={handleThresholdExceeded}
              />
              
              <RealtimeChart
                data={realtimeData.map(item => ({
                  ...item,
                  value: item.value * 0.8 + Math.random() * 10,
                  status: (item.value * 0.8 + Math.random() * 10) > 80 ? 'critical' :
                          (item.value * 0.8 + Math.random() * 10) > 60 ? 'warning' : 'normal' as 'normal' | 'warning' | 'critical'
                }))}
                title="实时网络流量监控"
                maxDataPoints={30}
                updateInterval={1500}
                showThresholds={true}
                warningThreshold={60}
                criticalThreshold={80}
              />
            </div>
          </div>

          {/* 多维数据分析 */}
          <div className="page-section">
            <div className="chart-grid chart-grid-2 fade-in-up" style={{animationDelay: '0.3s'}}>
              <MultiDimensionalChart
                data={multiDimData}
                title="机组性能雷达图"
                chartType="radar"
                dimensions={['效率', '出力', '可靠性', '成本', '环保指标']}
              />
              
              <MultiDimensionalChart
                data={multiDimData}
                title="机组性能热力图"
                chartType="heatmap"
                dimensions={['效率', '出力', '可靠性', '成本', '环保指标']}
              />
            </div>
          </div>

          {/* 平行坐标图 */}
          <div className="page-section">
            <div className="w-full fade-in-up" style={{animationDelay: '0.4s'}}>
              <MultiDimensionalChart
                data={multiDimData}
                title="机组性能平行坐标分析"
                chartType="parallel"
                height="500px"
                dimensions={['效率', '出力', '可靠性', '成本', '环保指标']}
              />
            </div>
          </div>

          {/* 统计信息 */}
          <div className="page-section">
            <div className="metric-grid metric-grid-4 fade-in-up" style={{animationDelay: '0.5s'}}>
              <div className="metric-card">
                <div className="metric-value text-electric-blue">
                  {interactiveData.length}
                </div>
                <div className="metric-title">历史数据点</div>
              </div>

              <div className="metric-card">
                <div className="metric-value text-status-success">
                  {realtimeData.length}
                </div>
                <div className="metric-title">实时数据点</div>
              </div>

              <div className="metric-card">
                <div className="metric-value text-electric-purple">
                  {multiDimData.length}
                </div>
                <div className="metric-title">分析对象</div>
              </div>

              <div className="metric-card">
                <div className="metric-value text-electric-orange">
                  {multiDimData[0]?.dimensions ? Object.keys(multiDimData[0].dimensions).length : 0}
                </div>
                <div className="metric-title">分析维度</div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
