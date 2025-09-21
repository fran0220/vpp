'use client'

export default function TestStylesPage() {
  return (
    <div className="page-container">
      <div className="page-content">
        {/* 测试标题 */}
        <div className="page-header fade-in-up">
          <h1 className="page-title">PowerTrading 电力主题设计系统测试</h1>
          <p className="page-subtitle">测试所有电力主题样式类和组件是否正常工作</p>
        </div>

        {/* 测试卡片 */}
        <div className="card-grid card-grid-2 fade-in-up" style={{animationDelay: '0.1s'}}>
          <div className="card-electric interactive-hover">
            <div className="card-content-standard">
              <h3 className="text-heading-3 text-electric-blue mb-spacing-md">Electric Card</h3>
              <p className="text-body text-foreground-secondary mb-spacing-md">这是一个电力主题卡片，使用了新的样式系统</p>
              <button className="btn-electric">Electric Button</button>
            </div>
          </div>

          <div className="card-electric-dark interactive-hover">
            <div className="card-content-standard">
              <h3 className="text-heading-3 text-electric-cyan mb-spacing-md">Electric Dark Card</h3>
              <p className="text-body text-foreground-secondary mb-spacing-md">这是一个深色电力主题卡片</p>
              <button className="btn-ghost-electric">Ghost Button</button>
            </div>
          </div>

          <div className="card-electric-glass interactive-hover">
            <div className="card-content-standard">
              <h3 className="text-heading-3 text-electric-green mb-spacing-md">Glass Card</h3>
              <p className="text-body text-foreground-secondary mb-spacing-md">这是一个玻璃效果卡片</p>
              <button className="btn-electric-outline">Outline Button</button>
            </div>
          </div>

          <div className="card-glow interactive-hover electric-pulse">
            <div className="card-content-standard">
              <h3 className="text-heading-3 text-electric-purple mb-spacing-md">Glow Card</h3>
              <p className="text-body text-foreground-secondary mb-spacing-md">这是一个发光效果卡片</p>
              <button className="btn-electric-danger">Danger Button</button>
            </div>
          </div>
        </div>

        {/* 测试按钮组 */}
        <div className="card-electric fade-in-up" style={{animationDelay: '0.2s'}}>
          <div className="card-content-standard">
            <h2 className="text-heading-2 text-foreground mb-spacing-lg">按钮系统测试</h2>
            <div className="button-group flex-wrap">
              <button className="btn-electric button-sm">小按钮</button>
              <button className="btn-electric button-md">中按钮</button>
              <button className="btn-electric button-lg">大按钮</button>
              <button className="btn-ghost-electric">Ghost按钮</button>
              <button className="btn-electric-outline">Outline按钮</button>
              <button className="btn-electric-danger">危险按钮</button>
            </div>
          </div>
        </div>

        {/* 测试状态指示器 */}
        <div className="card-electric fade-in-up" style={{animationDelay: '0.3s'}}>
          <div className="card-content-standard">
            <h2 className="text-heading-2 text-foreground mb-spacing-lg">状态指示器测试</h2>
            <div className="flex flex-wrap gap-spacing-md">
              <div className="power-status-normal">正常运行</div>
              <div className="power-status-warning">警告状态</div>
              <div className="power-status-critical">严重告警</div>
              <div className="power-status-offline">离线状态</div>
              <div className="badge-electric">电力徽章</div>
              <div className="badge-success">成功徽章</div>
            </div>
          </div>
        </div>

        {/* 测试动画效果 */}
        <div className="card-electric fade-in-up" style={{animationDelay: '0.4s'}}>
          <div className="card-content-standard">
            <h2 className="text-heading-2 text-foreground mb-spacing-lg">动画效果测试</h2>
            <div className="card-grid card-grid-3">
              <div className="card-glow hover-lift">
                <div className="p-spacing-md text-center">
                  <h4 className="text-heading-4 text-electric-blue">Hover Lift</h4>
                  <p className="text-body-small text-foreground-muted">悬停上升效果</p>
                </div>
              </div>
              <div className="card-glow hover-scale">
                <div className="p-spacing-md text-center">
                  <h4 className="text-heading-4 text-electric-cyan">Hover Scale</h4>
                  <p className="text-body-small text-foreground-muted">悬停缩放效果</p>
                </div>
              </div>
              <div className="card-glow hover-glow">
                <div className="p-spacing-md text-center">
                  <h4 className="text-heading-4 text-electric-green">Hover Glow</h4>
                  <p className="text-body-small text-foreground-muted">悬停发光效果</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 测试文本系统 */}
        <div className="card-electric fade-in-up" style={{animationDelay: '0.5s'}}>
          <div className="card-content-standard">
            <h2 className="text-heading-2 text-foreground mb-spacing-lg">文本系统测试</h2>
            <div className="space-y-4">
              <h1 className="text-heading-1 text-gradient-electric">标题 1 - 电力渐变</h1>
              <h2 className="text-heading-2 text-foreground">标题 2 - 主要文字</h2>
              <h3 className="text-heading-3 text-electric-blue">标题 3 - 电力蓝</h3>
              <h4 className="text-heading-4 text-electric-cyan">标题 4 - 电力青</h4>
              <p className="text-body-large text-foreground">大号正文文本</p>
              <p className="text-body text-foreground-secondary">普通正文文本</p>
              <p className="text-body-small text-foreground-muted">小号正文文本</p>
              <p className="text-caption text-foreground-muted">说明文字</p>
            </div>
          </div>
        </div>

        {/* 测试表单 */}
        <div className="card-electric fade-in-up" style={{animationDelay: '0.6s'}}>
          <div className="card-content-standard">
            <h2 className="text-heading-2 text-foreground mb-spacing-lg">表单系统测试</h2>
            <div className="form-section max-w-md">
              <div className="form-group">
                <label className="form-label">用户名</label>
                <input type="text" className="form-input" placeholder="请输入用户名" />
              </div>
              <div className="form-group">
                <label className="form-label">选择选项</label>
                <select className="select-base">
                  <option>选项1</option>
                  <option>选项2</option>
                  <option>选项3</option>
                </select>
              </div>
              <div className="form-actions">
                <button className="btn-electric">提交</button>
                <button className="btn-ghost-electric">取消</button>
              </div>
            </div>
          </div>
        </div>

        {/* 测试告警 */}
        <div className="page-section fade-in-up" style={{animationDelay: '0.7s'}}>
          <div className="space-y-4">
            <div className="alert-success">
              <p>这是一个成功消息 - 使用电力主题样式</p>
            </div>
            <div className="alert-warning">
              <p>这是一个警告消息 - 使用电力主题样式</p>
            </div>
            <div className="alert-critical">
              <p>这是一个严重告警消息 - 使用电力主题样式</p>
            </div>
            <div className="alert-info">
              <p>这是一个信息消息 - 使用电力主题样式</p>
            </div>
          </div>
        </div>

        {/* 测试电力数据展示 */}
        <div className="card-electric fade-in-up" style={{animationDelay: '0.8s'}}>
          <div className="card-content-standard">
            <h2 className="text-heading-2 text-foreground mb-spacing-lg">电力数据展示测试</h2>
            <div className="card-grid card-grid-4">
              <div className="power-metric">
                <div className="power-metric-value">326.4<span className="power-metric-unit">MW</span></div>
                <div className="power-metric-label">当前出力</div>
              </div>
              <div className="power-metric">
                <div className="power-metric-value text-electric-green">948.0<span className="power-metric-unit">MW</span></div>
                <div className="power-metric-label">装机容量</div>
              </div>
              <div className="power-metric">
                <div className="power-metric-value text-electric-orange">290.5<span className="power-metric-unit">%</span></div>
                <div className="power-metric-label">利用率</div>
              </div>
              <div className="power-metric">
                <div className="power-metric-value text-electric-purple">0.00<span className="power-metric-unit">元/MWh</span></div>
                <div className="power-metric-label">当前电价</div>
              </div>
            </div>
          </div>
        </div>

        {/* 调试信息 */}
        <div className="card-electric-dark fade-in-up" style={{animationDelay: '0.9s'}}>
          <div className="card-content-compact">
            <h3 className="text-heading-4 text-electric-cyan mb-spacing-md">样式系统状态:</h3>
            <div className="text-caption text-foreground-muted space-y-1">
              <p>✅ 电力主题背景已应用</p>
              <p>✅ 卡片样式系统已更新</p>
              <p>✅ 按钮样式系统已更新</p>
              <p>✅ 动画效果已添加</p>
              <p>✅ 颜色系统已完善</p>
              <p>✅ 文本系统已统一</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}