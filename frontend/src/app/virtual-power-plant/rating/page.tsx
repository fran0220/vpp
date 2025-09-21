'use client'

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/layout/Layout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
// PageHeader 已移除
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomTabs } from '@/components/ui/custom-tabs'
import { BaseChart } from '@/components/charts/BaseChart'
import { 
  Star, 
  TrendingUp, 
  Award, 
  Calendar, 
  Download, 
  RefreshCw,
  BarChart3,
  Target,
  CheckCircle,
  AlertTriangle,
  XCircle
} from 'lucide-react'

interface RatingRecord {
  id: string
  vppId: string
  vppName: string
  ratingPeriod: string
  overallRating: string
  capabilityScore: number
  responseScore: number
  finalScore: number
  status: 'active' | 'pending' | 'expired'
  evaluatedAt: string
  nextEvaluation: string
}

interface _RatingCriteria {
  capability: {
    observability: number
    measurability: number
    adjustability: number
    controllability: number
  }
  response: {
    accuracy: number
    timeliness: number
    stability: number
    compliance: number
  }
}

interface RatingAnalysis {
  distribution: Array<{
    rating: string
    count: number
    percentage: number
  }>
  trends: Array<{
    period: string
    avgScore: number
    ratingCount: number
  }>
  improvements: Array<{
    vppName: string
    previousRating: string
    currentRating: string
    improvement: number
  }>
}

export default function RatingManagementPage() {
  const [ratings, setRatings] = useState<RatingRecord[]>([])
  const [analysis, setAnalysis] = useState<RatingAnalysis | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('ratings')
  const [_selectedVpp, _setSelectedVpp] = useState<string>('')
  const [evaluationPeriod, setEvaluationPeriod] = useState(new Date().toISOString().slice(0, 7))

  // 获取评级数据
  const fetchRatings = useCallback(async () => {
    try {
      setLoading(true)
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch(`/api/vpp-rpd/rating/list?period=${evaluationPeriod}`)
      const data = await response.json()
      
      if (data.success) {
        setRatings(data.data.ratings)
        setAnalysis(data.data.analysis)
      }
    } catch (error) {
      console.error('获取评级数据失败:', error)
    } finally {
      setLoading(false)
    }
  }, [evaluationPeriod])

  // 执行评级评估
  const performEvaluation = async (vppId: string) => {
    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp-rpd/rating/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vpp_id: vppId,
          evaluation_period: evaluationPeriod
        })
      })
      
      if (response.ok) {
        await fetchRatings()
      }
    } catch (error) {
      console.error('评级评估失败:', error)
    }
  }

  // 批量评估
  const batchEvaluation = async () => {
    try {
      setLoading(true)
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp-rpd/rating/batch-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          evaluation_period: evaluationPeriod
        })
      })
      
      if (response.ok) {
        await fetchRatings()
      }
    } catch (error) {
      console.error('批量评估失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRatings()
  }, [fetchRatings])

  const getRatingBadge = (rating: string) => {
    const ratingConfig = {
      'A+': { variant: 'success' as const, color: 'text-green-400' },
      'A': { variant: 'success' as const, color: 'text-green-400' },
      'B+': { variant: 'electric' as const, color: 'text-blue-400' },
      'B': { variant: 'electric' as const, color: 'text-blue-400' },
      'C+': { variant: 'warning' as const, color: 'text-yellow-400' },
      'C': { variant: 'warning' as const, color: 'text-yellow-400' },
      'D': { variant: 'destructive' as const, color: 'text-red-400' }
    }
    
    const config = ratingConfig[rating as keyof typeof ratingConfig] || ratingConfig['D']
    return <Badge variant={config.variant}>{rating}</Badge>
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-5 h-5 text-status-success" />
      case 'pending':
        return <AlertTriangle className="w-5 h-5 text-status-warning" />
      case 'expired':
        return <XCircle className="w-5 h-5 text-status-error" />
      default:
        return <AlertTriangle className="w-5 h-5 text-foreground-muted" />
    }
  }

  const tabs = [
    { id: 'ratings', label: '评级列表', icon: Star },
    { id: 'analysis', label: '评级分析', icon: BarChart3 },
    { id: 'criteria', label: '评级标准', icon: Target },
    { id: 'trends', label: '趋势分析', icon: TrendingUp }
  ]

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="page-section">
            <div className="flex justify-end mb-spacing-lg">
              <div className="flex items-center gap-spacing-sm">
                <div className="flex items-center gap-spacing-sm">
                  <label className="text-sm text-foreground-muted">评估期间:</label>
                  <Input type="month" value={evaluationPeriod} onChange={(e) => setEvaluationPeriod(e.target.value)} className="w-40" />
                </div>
                <Button variant="electric" onClick={batchEvaluation} disabled={loading}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> 批量评估
                </Button>
              </div>
            </div>
          </div>

          {/* 评级概览统计 */}
          <div className="page-section">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="card-electric p-spacing-lg">
              <div className="flex-between">
                <div>
                  <p className="text-body-small text-foreground-muted">总评级数</p>
                  <p className="power-metric-value text-electric-orange">{ratings.length}</p>
                </div>
                <Star className="w-8 h-8 text-electric-orange" />
              </div>
            </Card>

            <Card className="card-electric p-spacing-lg">
              <div className="flex-between">
                <div>
                  <p className="text-body-small text-foreground-muted">A级及以上</p>
                  <p className="power-metric-value text-status-success">
                    {ratings.filter(r => r.overallRating.startsWith('A')).length}
                  </p>
                </div>
                <Award className="w-8 h-8 text-status-success" />
              </div>
            </Card>

            <Card className="card-electric p-spacing-lg">
              <div className="flex-between">
                <div>
                  <p className="text-body-small text-foreground-muted">平均分数</p>
                  <p className="power-metric-value text-electric-blue">
                    {ratings.length > 0 ? (ratings.reduce((sum, r) => sum + r.finalScore, 0) / ratings.length).toFixed(1) : 0}
                  </p>
                </div>
                <Target className="w-8 h-8 text-electric-blue" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground-muted">待评估</p>
                  <p className="text-2xl font-bold text-white">
                    {ratings.filter(r => r.status === 'pending').length}
                  </p>
                </div>
                <Calendar className="w-8 h-8 text-orange-400" />
              </div>
            </Card>
            </div>
          </div>

          {/* 标签页内容 */}
          <div className="page-section">
            <Card className="p-6">
            <CustomTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />

            <div className="mt-6">
              {activeTab === 'ratings' && (
                <div className="space-y-6">
                  {loading ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                    <p className="text-foreground-muted">加载评级数据...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-800">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              虚拟电厂
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              评级期间
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              能力建设分
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              响应执行分
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              综合评级
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              状态
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              下次评估
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-foreground-secondary uppercase">
                              操作
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {ratings.map((rating) => (
                            <tr key={rating.id} className="hover:bg-background-hover">
                              <td className="px-6 py-4">
                                <div className="text-sm font-medium text-foreground">{rating.vppName}</div>
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-secondary">
                                {rating.ratingPeriod}
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-foreground font-semibold">
                                  {rating.capabilityScore.toFixed(1)}
                                </div>
                                <div className="text-xs text-foreground-muted">30%权重</div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-foreground font-semibold">
                                  {rating.responseScore.toFixed(1)}
                                </div>
                                <div className="text-xs text-foreground-muted">70%权重</div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center space-x-2">
                                  {getRatingBadge(rating.overallRating)}
                                  <span className="text-sm text-foreground-muted">
                                    ({rating.finalScore.toFixed(1)})
                                  </span>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center space-x-2">
                                  {getStatusIcon(rating.status)}
                                  <span className="text-sm text-foreground-secondary capitalize">
                                    {rating.status}
                                  </span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-sm text-foreground-secondary">
                                {new Date(rating.nextEvaluation).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => performEvaluation(rating.vppId)}
                                    disabled={loading}
                                  >
                                    <RefreshCw className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'analysis' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">评级分布</h3>
                      {analysis && (
                        <div className="space-y-3">
                          {analysis.distribution.map((item, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                              <div className="flex items-center space-x-3">
                                {getRatingBadge(item.rating)}
                                <span className="text-white">{item.count} 个</span>
                              </div>
                              <span className="text-foreground-muted">{item.percentage.toFixed(1)}%</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>

                    <Card className="p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">评级改进</h3>
                      {analysis && (
                        <div className="space-y-3">
                          {analysis.improvements.map((item, index) => (
                            <div key={index} className="p-3 bg-gray-800 rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-white font-medium">{item.vppName}</span>
                                <div className="flex items-center space-x-2">
                                  {getRatingBadge(item.previousRating)}
                                  <span className="text-foreground-muted">→</span>
                                  {getRatingBadge(item.currentRating)}
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <TrendingUp className="w-4 h-4 text-green-400" />
                                <span className="text-green-400 text-sm">
                                  提升 {item.improvement.toFixed(1)} 分
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'criteria' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-white mb-4">评级标准说明</h3>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-blue-400 mb-4">能力建设评分 (30%权重)</h4>
                      <div className="space-y-4">
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">可观测能力 (25%)</h5>
                          <p className="text-foreground-muted text-sm">数据采集完整性、实时性、准确性</p>
                        </div>
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">可测量能力 (25%)</h5>
                          <p className="text-foreground-muted text-sm">计量设备配置、数据质量、标准符合性</p>
                        </div>
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">可调节能力 (25%)</h5>
                          <p className="text-foreground-muted text-sm">调节范围、调节速度、调节精度</p>
                        </div>
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">可控制能力 (25%)</h5>
                          <p className="text-foreground-muted text-sm">远程控制能力、自动化水平、安全性</p>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-green-400 mb-4">响应执行评分 (70%权重)</h4>
                      <div className="space-y-4">
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">响应准确性 (30%)</h5>
                          <p className="text-foreground-muted text-sm">指令执行偏差率、目标达成度</p>
                        </div>
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">响应及时性 (25%)</h5>
                          <p className="text-foreground-muted text-sm">响应时间、启动时间、调节速度</p>
                        </div>
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">响应稳定性 (25%)</h5>
                          <p className="text-foreground-muted text-sm">持续调节能力、波动控制、稳定性</p>
                        </div>
                        <div className="p-3 bg-gray-800 rounded-lg">
                          <h5 className="text-white font-medium mb-2">合规性 (20%)</h5>
                          <p className="text-foreground-muted text-sm">规则遵守、数据报送、安全运行</p>
                        </div>
                      </div>
                    </Card>
                  </div>

                  <Card className="p-6">
                    <h4 className="text-md font-semibold text-purple-400 mb-4">评级等级标准</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="p-3 bg-green-900/20 border border-green-500/20 rounded-lg text-center">
                        <Badge variant="success" className="mb-2">A+ / A</Badge>
                        <p className="text-green-400 font-semibold">90-100分</p>
                        <p className="text-foreground-muted text-sm">优秀</p>
                      </div>
                      <div className="p-3 bg-blue-900/20 border border-blue-500/20 rounded-lg text-center">
                        <Badge variant="electric" className="mb-2">B+ / B</Badge>
                        <p className="text-blue-400 font-semibold">70-89分</p>
                        <p className="text-foreground-muted text-sm">良好</p>
                      </div>
                      <div className="p-3 bg-yellow-900/20 border border-yellow-500/20 rounded-lg text-center">
                        <Badge variant="warning" className="mb-2">C+ / C</Badge>
                        <p className="text-yellow-400 font-semibold">60-69分</p>
                        <p className="text-foreground-muted text-sm">合格</p>
                      </div>
                      <div className="p-3 bg-red-900/20 border border-red-500/20 rounded-lg text-center">
                        <Badge variant="destructive" className="mb-2">D</Badge>
                        <p className="text-red-400 font-semibold">60分以下</p>
                        <p className="text-foreground-muted text-sm">不合格</p>
                      </div>
                    </div>
                  </Card>
                </div>
              )}

              {activeTab === 'trends' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4">评级趋势分析</h3>
                    {analysis && (
                      <BaseChart
                        data={analysis.trends}
                        type="line"
                        height="400px"
                        options={{
                          xAxis: { dataKey: 'period' },
                          lines: [
                            { dataKey: 'avgScore', stroke: '#3b82f6', name: '平均分数' },
                            { dataKey: 'ratingCount', stroke: '#10b981', name: '评级数量' }
                          ]
                        }}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">整体趋势</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">平均分数变化</span>
                          <span className="text-green-400 font-semibold">+2.3</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">A级比例变化</span>
                          <span className="text-green-400 font-semibold">+15%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">不合格比例</span>
                          <span className="text-red-400 font-semibold">-8%</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">能力建设</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">可观测能力</span>
                          <span className="text-blue-400 font-semibold">85.2</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">可测量能力</span>
                          <span className="text-blue-400 font-semibold">82.7</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">可调节能力</span>
                          <span className="text-blue-400 font-semibold">78.9</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">可控制能力</span>
                          <span className="text-blue-400 font-semibold">81.4</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h4 className="text-md font-semibold text-white mb-3">响应执行</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">响应准确性</span>
                          <span className="text-green-400 font-semibold">88.5</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">响应及时性</span>
                          <span className="text-green-400 font-semibold">86.2</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">响应稳定性</span>
                          <span className="text-green-400 font-semibold">84.7</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-foreground-muted">合规性</span>
                          <span className="text-green-400 font-semibold">92.1</span>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>
              )}
            </div>
            </Card>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  )
}
