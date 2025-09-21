'use client'

import Link from 'next/link'
import LandingNavbar from '@/components/landing/LandingNavbar'

const LandingPage = () => {
  const features = [
    {
      icon: '🏭',
      title: '虚拟电厂管理',
      description: '完整的虚拟电厂运营管理系统，支持第三方主体注册、资源"四可"认证、动态评级'
    },
    {
      icon: '🎯',
      title: '智能报价优化',
      description: '基于线性规划和机器学习的分段报价优化，支持保守、平衡、激进三种策略'
    },
    {
      icon: '🛡️',
      title: 'VaR风险控制',
      description: '历史模拟法、蒙特卡洛法、参数法三种VaR计算，实时风险监控和压力测试'
    },
    {
      icon: '🧠',
      title: 'LSTM-FCN预测',
      description: '增强版LSTM-FCN模型，多头注意力机制，不确定性量化，虚拟电厂调节能力预测'
    },
    {
      icon: '📊',
      title: '实时数据采集',
      description: '支持SCADA/DCS系统、智能电表数据采集，6种数据源自动爬取，15分钟粒度'
    },
    {
      icon: '📱',
      title: '移动端支持',
      description: '完整的响应式设计，支持手机、平板、桌面端，移动端优化组件和手势操作'
    },
    {
      icon: '🔧',
      title: '检修计划管理',
      description: '机组检修计划制定、状态跟踪、进度管理、影响分析，可视化检修日历'
    },
    {
      icon: '📋',
      title: '数据规范合规',
      description: '国网PMS设备编码规则，浙江交易中心数据格式标准，100%合规实现'
    }
  ]

  const stats = [
    { label: '系统模块', value: '28+', description: '覆盖电力交易全流程' },
    { label: '数据指标', value: '150+', description: '实时监控关键指标' },
    { label: '算法模型', value: '12+', description: '智能优化决策支持' },
    { label: '合规标准', value: '100%', description: '符合行业规范要求' }
  ]

  return (
    <div className="page-container animated-background">
      {/* Header */}
      <LandingNavbar />

      {/* Hero Section */}
      <section className="relative pt-36 pb-20 overflow-hidden">
        <div className="absolute inset-0 electric-gradient opacity-5"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="fade-in-up">
            <h1 className="text-5xl font-bold text-foreground mb-spacing-lg">
              <span className="text-gradient-electric">智能化</span>电力交易平台
            </h1>
            <p className="text-body-large text-foreground-secondary mt-spacing-lg leading-relaxed max-w-3xl mx-auto">
              集成虚拟电厂管理、智能报价优化、风险控制、负荷预测于一体的现代化电力交易辅助决策系统，
              为电力市场参与者提供全方位的交易支持和风险管理服务
            </p>
            <div className="responsive-flex-col gap-4 mt-spacing-xl justify-center">
              <Link href="/dashboard" className="btn-electric button-lg">
                进入系统
              </Link>
              <Link href="/landing/demo" className="btn-ghost-electric button-lg">
                系统演示
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-background-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card-grid card-grid-4">
            {stats.map((stat, index) => (
              <div key={index} className="metric-card interactive-hover fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="text-center">
                  <div className="text-heading-1 text-electric-blue mb-2 font-bold">
                    {stat.value}
                  </div>
                  <h3 className="text-heading-4 text-foreground mb-2">{stat.label}</h3>
                  <p className="text-body-small text-foreground-muted">{stat.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 fade-in-up">
            <h2 className="text-heading-1 text-foreground mb-4">
              <span className="text-gradient-electric">核心功能</span>特色
            </h2>
            <p className="text-body-large text-foreground-secondary max-w-2xl mx-auto">
              基于先进算法和行业最佳实践，为电力交易提供智能化解决方案
            </p>
          </div>
          
          <div className="card-grid card-grid-4">
            {features.map((feature, index) => (
              <div key={index} className="card-electric interactive-hover fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="card-content-standard">
                  <div className="text-4xl mb-4 text-center">{feature.icon}</div>
                  <h3 className="text-heading-4 text-foreground mb-3 text-center">{feature.title}</h3>
                  <p className="text-body-small text-foreground-muted leading-relaxed text-center">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12 fade-in-up">
            <Link href="/landing/features" className="btn-electric button-lg">
              查看详细功能
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-background-secondary/30">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <div className="fade-in-up">
            <h2 className="text-heading-1 text-foreground mb-6">
              开始您的<span className="text-gradient-electric">智能电力交易</span>之旅
            </h2>
            <p className="text-body-large text-foreground-secondary mb-8 max-w-2xl mx-auto">
              立即体验我们的系统，感受人工智能在电力交易中的强大能力
            </p>
            <div className="button-group justify-center">
              <Link href="/login" className="btn-electric button-lg">
                立即登录
              </Link>
              <Link href="/landing/demo" className="btn-ghost-electric button-lg">
                观看演示
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-8 h-8 electric-gradient rounded-lg flex items-center justify-center">
                <span className="text-background font-bold">⚡</span>
              </div>
              <h3 className="text-heading-4 text-foreground">浙江省电力交易辅助系统</h3>
            </div>
            <p className="text-body-small text-foreground-muted">
              © 2024 浙江省电力交易辅助系统. 保留所有权利.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage