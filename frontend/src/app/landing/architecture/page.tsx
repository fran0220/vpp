'use client'

import LandingNavbar from '@/components/landing/LandingNavbar'
import { Database, Cloud, Shield, Cpu, Network, Code, Monitor } from 'lucide-react'

const ArchitecturePage = () => {
  const architectureLayers = [
    {
      name: '前端层',
      icon: Monitor,
      description: '用户界面和交互层',
      technologies: ['Next.js 15', 'React 18', 'TypeScript', 'Tailwind CSS', 'Zustand'],
      features: ['服务端渲染', 'App Router', '组件化开发', '响应式设计'],
      color: 'blue'
    },
    {
      name: '应用层',
      icon: Code,
      description: '业务逻辑和API服务',
      technologies: ['FastAPI', 'Python 3.11', 'Pydantic', 'SQLAlchemy', 'Celery'],
      features: ['异步处理', '数据验证', 'ORM映射', '任务队列'],
      color: 'green'
    },
    {
      name: '智能算法层',
      icon: Cpu,
      description: 'AI/ML模型和算法',
      technologies: ['PyTorch', 'scikit-learn', 'NumPy', 'Pandas', 'LSTM-FCN'],
      features: ['深度学习', '预测分析', '优化算法', '风险评估'],
      color: 'purple'
    },
    {
      name: '数据层',
      icon: Database,
      description: '数据存储和管理',
      technologies: ['PostgreSQL', 'Redis', 'InfluxDB', 'SQLite', 'pandas'],
      features: ['关系数据库', '时序数据', '缓存存储', '数据分析'],
      color: 'orange'
    }
  ]

  const systemModules = [
    {
      name: '虚拟电厂管理',
      description: '资源聚合和管理',
      components: ['资源注册', '认证管理', '动态评级', '聚合优化']
    },
    {
      name: '交易优化',
      description: '智能报价和策略',
      components: ['线性规划', '策略引擎', '风险评估', '结果分析']
    },
    {
      name: '预测分析',
      description: 'AI驱动的预测模型',
      components: ['LSTM-FCN', '负荷预测', '价格预测', '不确定性量化']
    },
    {
      name: '风险管理',
      description: 'VaR风险控制系统',
      components: ['历史模拟', 'Monte Carlo', '压力测试', '风险监控']
    },
    {
      name: '数据采集',
      description: '多源数据集成',
      components: ['SCADA接口', '数据爬虫', '质量验证', '实时处理']
    },
    {
      name: '监控告警',
      description: '系统监控和运维',
      components: ['性能监控', '异常检测', '告警推送', '日志分析']
    }
  ]

  const securityFeatures = [
    {
      icon: Shield,
      title: '身份认证',
      description: 'NextAuth.js + JWT 身份验证'
    },
    {
      icon: Network,
      title: '网络安全',
      description: 'HTTPS + 安全请求头'
    },
    {
      icon: Database,
      title: '数据安全',
      description: '数据验证 + SQL注入防护'
    },
    {
      icon: Cloud,
      title: '访问控制',
      description: 'RBAC 角色权限管理'
    }
  ]

  const getColorClasses = (color: string) => {
    const colorMap = {
      blue: 'border-electric-blue/30 bg-electric-blue/5',
      green: 'border-electric-green/30 bg-electric-green/5',
      purple: 'border-electric-purple/30 bg-electric-purple/5',
      orange: 'border-electric-orange/30 bg-electric-orange/5'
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
            <span className="text-gradient-electric">技术架构</span>设计
          </h1>
          <p className="text-body-large text-foreground-secondary max-w-3xl mx-auto">
            基于现代化技术栈构建的分层架构，确保系统的高可用性、可扩展性和安全性
          </p>
        </div>

        {/* Architecture Layers */}
        <div className="mb-20">
          <h2 className="text-heading-2 text-foreground mb-8 text-center fade-in-up">系统分层架构</h2>
          <div className="space-y-6">
            {architectureLayers.map((layer, index) => {
              const Icon = layer.icon
              const colorClasses = getColorClasses(layer.color)
              
              return (
                <div 
                  key={index} 
                  className={`card-electric interactive-hover fade-in-up border-2 ${colorClasses}`}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="card-content-standard">
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 electric-gradient rounded-xl flex items-center justify-center electric-glow">
                          <Icon className="w-6 h-6 text-background" />
                        </div>
                        <div>
                          <h3 className="text-heading-4 text-foreground">{layer.name}</h3>
                          <p className="text-body-small text-foreground-muted">{layer.description}</p>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="text-body font-medium text-foreground mb-2">核心技术</h4>
                        <div className="flex flex-wrap gap-1">
                          {layer.technologies.map((tech, techIndex) => (
                            <span key={techIndex} className="badge-electric text-xs">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="lg:col-span-2">
                        <h4 className="text-body font-medium text-foreground mb-2">主要特性</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {layer.features.map((feature, featureIndex) => (
                            <span key={featureIndex} className="text-body-small text-foreground-secondary">
                              • {feature}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* System Modules */}
        <div className="mb-20">
          <h2 className="text-heading-2 text-foreground mb-8 text-center fade-in-up">核心业务模块</h2>
          <div className="card-grid card-grid-3">
            {systemModules.map((module, index) => (
              <div 
                key={index} 
                className="card-electric interactive-hover fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="card-content-standard">
                  <h3 className="text-heading-4 text-foreground mb-2">{module.name}</h3>
                  <p className="text-body-small text-foreground-muted mb-4">{module.description}</p>
                  <div className="space-y-2">
                    {module.components.map((component, componentIndex) => (
                      <div key={componentIndex} className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-electric-blue rounded-full"></div>
                        <span className="text-body-small text-foreground-secondary">{component}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Security Features */}
        <div className="mb-20">
          <h2 className="text-heading-2 text-foreground mb-8 text-center fade-in-up">安全保障</h2>
          <div className="card-grid card-grid-4">
            {securityFeatures.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div 
                  key={index} 
                  className="card-electric interactive-hover fade-in-up text-center"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="card-content-standard">
                    <div className="w-12 h-12 bg-electric-red/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <Icon className="w-6 h-6 text-electric-red" />
                    </div>
                    <h3 className="text-heading-5 text-foreground mb-2">{feature.title}</h3>
                    <p className="text-body-small text-foreground-muted">{feature.description}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Technical Highlights */}
        <div className="card-electric p-spacing-3xl text-center fade-in-up">
          <h2 className="text-heading-2 text-foreground mb-6">技术亮点</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="text-heading-1 text-electric-blue font-bold mb-2">99.9%</div>
              <h3 className="text-heading-5 text-foreground mb-2">系统可用性</h3>
              <p className="text-body-small text-foreground-muted">高可用架构设计</p>
            </div>
            <div>
              <div className="text-heading-1 text-electric-green font-bold mb-2">&lt;100ms</div>
              <h3 className="text-heading-5 text-foreground mb-2">响应时间</h3>
              <p className="text-body-small text-foreground-muted">毫秒级数据处理</p>
            </div>
            <div>
              <div className="text-heading-1 text-electric-purple font-bold mb-2">1000+</div>
              <h3 className="text-heading-5 text-foreground mb-2">并发用户</h3>
              <p className="text-body-small text-foreground-muted">高并发支持能力</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ArchitecturePage