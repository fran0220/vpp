'use client'

import Link from 'next/link'
import LandingNavbar from '@/components/landing/LandingNavbar'
import { Play, Monitor, Smartphone, Code, BarChart3, Shield, Zap } from 'lucide-react'

const DemoPage = () => {
  const demoSections = [
    {
      icon: Monitor,
      title: '系统概览演示',
      description: '了解整体系统架构和主要功能模块',
      duration: '5分钟',
      highlights: ['系统架构介绍', '核心功能演示', '用户界面导览', '数据流程说明'],
      videoUrl: '#demo-overview',
      color: 'blue'
    },
    {
      icon: Zap,
      title: '虚拟电厂管理',
      description: '虚拟电厂注册、认证和动态评级演示',
      duration: '8分钟',
      highlights: ['第三方主体注册', '资源四可认证', '动态评级系统', 'VPP聚合管理'],
      videoUrl: '#demo-vpp',
      color: 'green'
    },
    {
      icon: BarChart3,
      title: '智能报价优化',
      description: '线性规划算法和报价策略演示',
      duration: '6分钟',
      highlights: ['线性规划算法', '三种策略模式', '历史数据分析', '优化结果展示'],
      videoUrl: '#demo-optimization',
      color: 'purple'
    },
    {
      icon: Shield,
      title: '风险管理系统',
      description: 'VaR风险控制和压力测试演示',
      duration: '7分钟',
      highlights: ['VaR计算方法', '风险监控面板', '压力测试分析', '风险预警机制'],
      videoUrl: '#demo-risk',
      color: 'red'
    },
    {
      icon: Code,
      title: 'API接口展示',
      description: '系统API接口和数据交互演示',
      duration: '4分钟',
      highlights: ['RESTful API', 'WebSocket通信', '数据格式标准', '接口调用示例'],
      videoUrl: '#demo-api',
      color: 'cyan'
    },
    {
      icon: Smartphone,
      title: '移动端体验',
      description: '移动设备响应式设计和操作演示',
      duration: '3分钟',
      highlights: ['响应式布局', '移动端优化', '触摸操作', '离线功能'],
      videoUrl: '#demo-mobile',
      color: 'orange'
    }
  ]

  const liveFeatures = [
    {
      title: '实时数据监控',
      description: '查看实时的电力市场数据和交易情况',
      action: '立即体验',
      link: '/dashboard'
    },
    {
      title: '交易策略测试',
      description: '在测试环境中尝试不同的交易策略',
      action: '开始测试',
      link: '/trading'
    },
    {
      title: '风险分析工具',
      description: '使用VaR模型分析投资组合风险',
      action: '风险评估',
      link: '/reports/risk'
    },
    {
      title: '预测模型体验',
      description: '体验LSTM-FCN负荷预测功能',
      action: '查看预测',
      link: '/prediction'
    }
  ]

  const getColorClasses = (color: string) => {
    const colorMap = {
      blue: 'text-electric-blue bg-electric-blue/10 border-electric-blue/20',
      green: 'text-electric-green bg-electric-green/10 border-electric-green/20',
      purple: 'text-electric-purple bg-electric-purple/10 border-electric-purple/20',
      red: 'text-electric-red bg-electric-red/10 border-electric-red/20',
      cyan: 'text-electric-cyan bg-electric-cyan/10 border-electric-cyan/20',
      orange: 'text-electric-orange bg-electric-orange/10 border-electric-orange/20'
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
            <span className="text-gradient-electric">系统演示</span>中心
          </h1>
          <p className="text-body-large text-foreground-secondary max-w-3xl mx-auto">
            通过视频演示和在线体验，全面了解浙江省电力交易辅助系统的强大功能
          </p>
        </div>

        {/* Demo Videos */}
        <div className="mb-20">
          <h2 className="text-heading-2 text-foreground mb-8 text-center fade-in-up">功能演示视频</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {demoSections.map((demo, index) => {
              const Icon = demo.icon
              const colorClasses = getColorClasses(demo.color)
              
              return (
                <div 
                  key={index} 
                  className="card-electric interactive-hover fade-in-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="card-content-standard">
                    {/* Video Placeholder */}
                    <div className="relative mb-4 aspect-video bg-background-tertiary rounded-lg overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <button className="w-16 h-16 bg-electric-blue/20 rounded-full flex items-center justify-center backdrop-blur-sm border border-electric-blue/30 hover:bg-electric-blue/30 transition-colors">
                          <Play className="w-8 h-8 text-electric-blue ml-1" />
                        </button>
                      </div>
                      <div className="absolute top-4 right-4 bg-background-card/80 backdrop-blur-sm rounded-lg px-2 py-1">
                        <span className="text-body-small text-foreground">{demo.duration}</span>
                      </div>
                    </div>

                    {/* Demo Info */}
                    <div className="flex items-start space-x-4 mb-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses} border`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-heading-4 text-foreground mb-2">{demo.title}</h3>
                        <p className="text-body-small text-foreground-muted">{demo.description}</p>
                      </div>
                    </div>

                    {/* Highlights */}
                    <div>
                      <h4 className="text-body font-medium text-foreground mb-2">演示要点</h4>
                      <div className="grid grid-cols-2 gap-1">
                        {demo.highlights.map((highlight, highlightIndex) => (
                          <div key={highlightIndex} className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-electric-blue rounded-full"></div>
                            <span className="text-body-small text-foreground-secondary">{highlight}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Live Demo Section */}
        <div className="mb-16">
          <h2 className="text-heading-2 text-foreground mb-8 text-center fade-in-up">在线体验</h2>
          <div className="card-grid card-grid-2">
            {liveFeatures.map((feature, index) => (
              <div 
                key={index} 
                className="card-electric interactive-hover fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="card-content-standard">
                  <h3 className="text-heading-4 text-foreground mb-2">{feature.title}</h3>
                  <p className="text-body-small text-foreground-muted mb-4">{feature.description}</p>
                  <Link 
                    href={feature.link} 
                    className="btn-electric w-full justify-center"
                  >
                    {feature.action}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Demo Request */}
        <div className="card-electric p-spacing-3xl text-center fade-in-up">
          <h2 className="text-heading-2 text-foreground mb-4">
            预约专属演示
          </h2>
          <p className="text-body-large text-foreground-secondary mb-8 max-w-2xl mx-auto">
            想要更深入了解系统功能？我们的技术专家可以为您提供一对一的专属演示服务
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-electric-blue/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Monitor className="w-6 h-6 text-electric-blue" />
              </div>
              <h3 className="text-heading-5 text-foreground mb-1">在线演示</h3>
              <p className="text-body-small text-foreground-muted">30-60分钟远程演示</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-electric-green/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Code className="w-6 h-6 text-electric-green" />
              </div>
              <h3 className="text-heading-5 text-foreground mb-1">技术交流</h3>
              <p className="text-body-small text-foreground-muted">深度技术讨论</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-electric-purple/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Zap className="w-6 h-6 text-electric-purple" />
              </div>
              <h3 className="text-heading-5 text-foreground mb-1">定制方案</h3>
              <p className="text-body-small text-foreground-muted">个性化解决方案</p>
            </div>
          </div>

          <div className="button-group justify-center">
            <Link href="/login" className="btn-electric button-lg">
              立即体验
            </Link>
            <button className="btn-ghost-electric button-lg">
              预约演示
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DemoPage