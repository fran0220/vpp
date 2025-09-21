'use client'

import Link from 'next/link'
import LandingNavbar from '@/components/landing/LandingNavbar'
import { CheckCircle, Zap, Shield, Brain, BarChart3, Smartphone, Settings, FileCheck } from 'lucide-react'

const FeaturesPage = () => {
  const detailedFeatures = [
    {
      icon: Zap,
      title: '虚拟电厂管理',
      description: '完整的虚拟电厂运营管理系统',
      details: [
        '第三方主体注册和审核流程',
        '资源"四可"认证（可观、可测、可控、可调）',
        '动态评级系统和信用管理',
        '电站接入和退出管理',
        'VPP聚合资源优化配置'
      ],
      color: 'blue'
    },
    {
      icon: BarChart3,
      title: '智能报价优化',
      description: '基于线性规划和机器学习的分段报价优化',
      details: [
        '线性规划算法优化报价策略',
        '保守、平衡、激进三种策略模式',
        '历史数据驱动的价格预测',
        '多时段分段报价自动生成',
        'Monte Carlo模拟风险评估'
      ],
      color: 'green'
    },
    {
      icon: Shield,
      title: 'VaR风险控制',
      description: '多维度风险管理和控制系统',
      details: [
        '历史模拟法VaR计算',
        'Monte Carlo方法风险建模',
        '参数法快速风险评估',
        '实时风险监控和预警',
        '压力测试和情景分析'
      ],
      color: 'red'
    },
    {
      icon: Brain,
      title: 'LSTM-FCN预测',
      description: '增强版深度学习预测模型',
      details: [
        '多头注意力机制增强特征提取',
        '时间序列和频域特征融合',
        '不确定性量化和置信区间',
        '虚拟电厂调节能力预测',
        '负荷曲线和价格趋势预测'
      ],
      color: 'purple'
    },
    {
      icon: BarChart3,
      title: '实时数据采集',
      description: '多源异构数据集成和处理',
      details: [
        'SCADA/DCS系统数据接口',
        '智能电表数据采集',
        '6种外部数据源爬取',
        '15分钟粒度实时更新',
        '数据质量验证和清洗'
      ],
      color: 'cyan'
    },
    {
      icon: Smartphone,
      title: '移动端支持',
      description: '全平台响应式设计',
      details: [
        '手机、平板、桌面端适配',
        '移动端优化组件设计',
        '触摸手势操作支持',
        '离线数据缓存',
        'PWA渐进式Web应用'
      ],
      color: 'orange'
    },
    {
      icon: Settings,
      title: '检修计划管理',
      description: '设备检修全生命周期管理',
      details: [
        '检修计划制定和审批',
        '检修状态实时跟踪',
        '检修进度管理和提醒',
        '检修影响分析和评估',
        '可视化检修日历'
      ],
      color: 'indigo'
    },
    {
      icon: FileCheck,
      title: '数据规范合规',
      description: '严格遵循行业标准和规范',
      details: [
        '国网PMS设备编码规则',
        '浙江交易中心数据格式标准',
        'IEC 61970/61968标准兼容',
        '电力行业网络安全规范',
        '数据备份和灾难恢复'
      ],
      color: 'green'
    }
  ]

  const getColorClasses = (color: string) => {
    const colorMap = {
      blue: 'text-electric-blue bg-electric-blue/10 border-electric-blue/20',
      green: 'text-electric-green bg-electric-green/10 border-electric-green/20',
      red: 'text-electric-red bg-electric-red/10 border-electric-red/20',
      purple: 'text-electric-purple bg-electric-purple/10 border-electric-purple/20',
      cyan: 'text-electric-cyan bg-electric-cyan/10 border-electric-cyan/20',
      orange: 'text-electric-orange bg-electric-orange/10 border-electric-orange/20',
      indigo: 'text-electric-blue bg-electric-blue/10 border-electric-blue/20'
    }
    return colorMap[color as keyof typeof colorMap] || colorMap.blue
  }

  return (
    <div className="page-container animated-background">
      {/* Header */}
      <LandingNavbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        {/* Page Title */}
        <div className="text-center mb-16 fade-in-up">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            <span className="text-gradient-electric">功能特色</span>详解
          </h1>
          <p className="text-body-large text-foreground-secondary max-w-3xl mx-auto">
            深入了解我们的核心功能模块，每个功能都经过精心设计，为电力交易提供专业化支持
          </p>
        </div>

        {/* Features Grid */}
        <div className="space-y-12">
          {detailedFeatures.map((feature, index) => {
            const Icon = feature.icon
            const colorClasses = getColorClasses(feature.color)
            
            return (
              <div 
                key={index} 
                className={`card-electric interactive-hover fade-in-up ${index % 2 === 1 ? 'slide-in-right' : 'slide-in-left'}`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="card-content-loose">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                    {/* Icon and Title */}
                    <div className="lg:col-span-1">
                      <div className={`w-16 h-16 rounded-xl flex items-center justify-center mb-4 ${colorClasses} border`}>
                        <Icon className="w-8 h-8" />
                      </div>
                      <h3 className="text-heading-3 text-foreground mb-3">{feature.title}</h3>
                      <p className="text-body text-foreground-secondary leading-relaxed">
                        {feature.description}
                      </p>
                    </div>

                    {/* Feature Details */}
                    <div className="lg:col-span-2">
                      <h4 className="text-heading-4 text-foreground mb-4">核心功能</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {feature.details.map((detail, detailIndex) => (
                          <div key={detailIndex} className="flex items-start space-x-3">
                            <CheckCircle className="w-5 h-5 text-electric-green mt-0.5 flex-shrink-0" />
                            <span className="text-body-small text-foreground-secondary">{detail}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* CTA Section */}
        <div className="mt-20 text-center fade-in-up">
          <div className="card-electric p-spacing-3xl">
            <h2 className="text-heading-2 text-foreground mb-4">
              体验完整功能
            </h2>
            <p className="text-body-large text-foreground-secondary mb-8 max-w-2xl mx-auto">
              立即登录系统，体验这些强大的功能如何为您的电力交易业务提供支持
            </p>
            <div className="button-group justify-center">
              <Link href="/login" className="btn-electric button-lg">
                立即体验
              </Link>
              <Link href="/landing/demo" className="btn-ghost-electric button-lg">
                观看演示
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FeaturesPage