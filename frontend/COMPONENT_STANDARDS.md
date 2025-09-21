# PowerTrading前端组件使用规范

## 概述

本文档定义了PowerTrading前端项目的组件使用标准，确保整个应用的视觉效果一致性和代码可维护性。

## 核心原则

1. **统一设计系统** - 使用统一的CSS类和组件
2. **组件复用** - 优先使用共享组件库
3. **一致的间距** - 使用标准化的间距系统
4. **标准化布局** - 使用统一的页面布局模式

## 页面布局标准

### 标准页面结构
```jsx
<ProtectedRoute>
  <Layout>
    <div className="page-content">
      {/* 页面内容 */}
    </div>
  </Layout>
</ProtectedRoute>
```

### 页面容器类
- `page-content` - 主要页面内容容器（padding: 2rem, max-width: 1400px）
- `page-section` - 页面区域分割（margin-bottom: 2rem）
- `page-header` - 页面标题区域（已废弃，现在不显示标题）

## 间距系统

### 边距 (Margin)
- `m-spacing-xs` - 0.25rem
- `m-spacing-sm` - 0.5rem  
- `m-spacing-md` - 1rem
- `m-spacing-lg` - 1.5rem
- `m-spacing-xl` - 2rem
- `m-spacing-2xl` - 2.5rem
- `m-spacing-3xl` - 3rem

### 内边距 (Padding)
- `p-spacing-xs` - 0.25rem
- `p-spacing-sm` - 0.5rem
- `p-spacing-md` - 1rem
- `p-spacing-lg` - 1.5rem
- `p-spacing-xl` - 2rem
- `p-spacing-2xl` - 2.5rem
- `p-spacing-3xl` - 3rem

### 间隙 (Gap)
- `gap-spacing-xs` - 0.25rem
- `gap-spacing-sm` - 0.5rem
- `gap-spacing-md` - 1rem
- `gap-spacing-lg` - 1.5rem
- `gap-spacing-xl` - 2rem

## 组件使用标准

### 1. 卡片组件

**推荐使用：**
```jsx
<div className="card-electric">
  <div className="card-content-standard">
    {/* 内容 */}
  </div>
</div>
```

**网格布局：**
- `card-grid card-grid-2` - 两列网格
- `card-grid card-grid-3` - 三列网格  
- `card-grid card-grid-4` - 四列网格

### 2. 统计指标卡片

**使用MetricCard组件：**
```jsx
import { MetricCard } from '@/components/shared'

<MetricCard
  title="总数量"
  value={1234}
  icon={Zap}
  color="blue"
  description="系统总览"
/>
```

### 3. 数据表格

**使用DataTable组件：**
```jsx
import { DataTable } from '@/components/shared'

<DataTable
  columns={[
    { key: 'name', title: '名称' },
    { key: 'status', title: '状态', render: (value) => <StatusBadge status={value} /> }
  ]}
  data={data}
  loading={loading}
  pagination={pagination}
  onPageChange={handlePageChange}
/>
```

### 4. 筛选面板

**使用FilterPanel组件：**
```jsx
import { FilterPanel } from '@/components/shared'

<FilterPanel
  fields={[
    {
      key: 'search',
      label: '搜索',
      type: 'search',
      value: searchTerm,
      onChange: setSearchTerm
    }
  ]}
  onSearch={handleSearch}
  onReset={handleReset}
  resultCount={total}
/>
```

### 5. 状态徽章

**使用StatusBadge组件：**
```jsx
import { StatusBadge } from '@/components/shared'

<StatusBadge status="active" />
<StatusBadge status="pending" variant="warning" />
<StatusBadge 
  status="A" 
  customConfig={{
    A: { label: 'A级认证', className: 'badge-success' }
  }}
/>
```

### 6. 加载状态

**使用LoadingState组件：**
```jsx
import { LoadingState } from '@/components/shared'

<LoadingState
  message="加载中..."
  size="lg"
  variant="spinner"
  fullPage
/>
```

### 7. 空状态

**使用EmptyState组件：**
```jsx
import { EmptyState } from '@/components/shared'

<EmptyState
  icon={FileText}
  title="暂无数据"
  description="目前还没有任何记录"
  action={{
    label: "创建新记录",
    onClick: handleCreate
  }}
/>
```

## 表单组件标准

### 表单结构
```jsx
<div className="form-section">
  <div className="form-row">
    <div className="form-group">
      <label className="form-label">标签</label>
      <input className="form-input" />
    </div>
  </div>
  <div className="form-actions">
    <button className="btn-electric">提交</button>
    <button className="btn-ghost-electric">取消</button>
  </div>
</div>
```

### 表单类
- `form-group` - 表单字段组
- `form-label` - 表单标签
- `form-input` - 输入框
- `select-base` - 选择框
- `form-actions` - 按钮组

## 按钮系统

### 按钮类
- `btn-electric` - 主要按钮（蓝色）
- `btn-ghost-electric` - 次要按钮（透明边框）
- `btn-danger` - 危险按钮（红色）

### 按钮尺寸
- `button-sm` - 小按钮
- `button-md` - 中等按钮（默认）
- `button-lg` - 大按钮

## 布局工具类

### Flexbox工具
- `flex-center` - 居中对齐
- `flex-start` - 左对齐
- `flex-between` - 两端对齐
- `flex-end` - 右对齐
- `flex-col-center` - 垂直居中
- `flex-col-start` - 垂直左对齐

### 响应式布局
- `responsive-flex` - 响应式flex布局
- `responsive-flex-col` - 移动端垂直，桌面端水平

## 颜色系统

### 主题色
- `text-electric-blue` - 主要蓝色
- `text-electric-cyan` - 青色
- `text-electric-green` - 绿色
- `text-electric-red` - 红色
- `text-electric-orange` - 橙色
- `text-electric-purple` - 紫色

### 背景色
- `bg-background` - 主背景色 (#f8fafc)
- `bg-background-secondary` - 次要背景色 (#f1f5f9)
- `bg-background-tertiary` - 第三背景色 (#e2e8f0)
- `bg-background-card` - 卡片背景色 (#ffffff)

### 文字色
- `text-foreground` - 主要文字色 (#1e293b)
- `text-foreground-secondary` - 次要文字色 (#64748b)
- `text-foreground-muted` - 弱化文字色 (#94a3b8)

## 禁止使用的组件

### 避免使用shadcn/ui组件
❌ 不推荐：
```jsx
import { Card, CardContent, CardHeader } from '@/components/ui/card'
```

✅ 推荐：
```jsx
<div className="card-electric">
  <div className="card-content-standard">
    {/* 内容 */}
  </div>
</div>
```

### 避免混用Tailwind原始类
❌ 不推荐：
```jsx
<div className="p-6 mb-4 bg-white rounded-lg">
```

✅ 推荐：
```jsx
<div className="card-electric p-spacing-lg mb-spacing-md">
```

## 视觉效果系统

### 动画效果类
- `fade-in-up` - 从下往上淡入动画
- `slide-in-left` - 从左侧滑入动画
- `slide-in-right` - 从右侧滑入动画
- `interactive-hover` - 悬浮交互效果（上移+阴影）
- `electric-pulse` - 电力脉冲光效
- `electric-glow` - 静态电力光效
- `electric-glow-hover` - 悬浮时电力光效
- `float-animation` - 浮动动画
- `shimmer-effect` - 光泽流动效果

### 背景和光效
- `glass-effect` - 磨砂玻璃效果
- `card-glow` - 卡片光晕效果
- `shadow-glow` - 阴影光效
- `animated-background` - 动态背景渐变

### 渐变样式
- `electric-gradient` - 电蓝色渐变
- `power-gradient` - 绿色电力渐变
- `text-gradient-electric` - 电蓝色文字渐变

## 工业级专业化组件

### 数据中心样式
```jsx
// 高级数据中心卡片
<div className="data-center-card">
  <div className="card-content-standard">
    {/* 内容 */}
  </div>
</div>
```

### 控制台面板
```jsx
// 带扫描线效果的控制面板
<div className="control-panel">
  <h3>系统控制台</h3>
  <div>控制项内容</div>
</div>
```

### 状态指示器
```jsx
// 专业状态指示器
<span className="status-indicator-pro status-online">系统在线</span>
<span className="status-indicator-pro status-warning">警告状态</span>
<span className="status-indicator-pro status-offline">离线状态</span>
```

### 高级表格
```jsx
// 工业级数据表格
<table className="advanced-table">
  <thead>
    <tr>
      <th>设备名称</th>
      <th>状态</th>
      <th>数值</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>发电机组1</td>
      <td>运行中</td>
      <td>2400MW</td>
    </tr>
  </tbody>
</table>
```

### 监控屏幕
```jsx
// 实时监控屏幕
<div className="monitor-screen">
  <div className="p-spacing-lg">
    <h2>实时监控</h2>
    {/* 监控内容 */}
  </div>
</div>
```

### 消息面板
```jsx
// 警告面板
<div className="alert-panel">
  <h4>系统警告</h4>
  <p>检测到异常数据，请及时处理</p>
</div>

// 成功面板
<div className="success-panel">
  <h4>操作成功</h4>
  <p>数据已成功保存</p>
</div>
```

## 依赖优化

### 已移除的冗余依赖
- `recharts` - 已统一使用ECharts
- `class-variance-authority` - 使用标准CSS类替代
- `tailwindcss-animate` - 使用自定义动画替代
- `@radix-ui/react-label` - 使用原生label元素
- `@radix-ui/react-slot` - 不再需要
- `@radix-ui/react-tabs` - 使用自定义标签页组件

### 保留的核心依赖
- `echarts` + `echarts-for-react` - 图表可视化
- `lucide-react` - 图标库
- `tailwind-merge` + `clsx` - 样式合并工具
- `@radix-ui/react-progress` - 进度组件
- `@radix-ui/react-select` - 选择组件

### 使用示例
```jsx
// 带动画的卡片
<div className="card-electric interactive-hover fade-in-up">
  <div className="card-content-standard">
    内容
  </div>
</div>

// 科技感页面头部
<div className="relative">
  <div className="absolute inset-0 electric-gradient opacity-10 rounded-2xl blur-xl"></div>
  <div className="relative glass-effect rounded-2xl p-spacing-xl">
    <div className="flex-start gap-3">
      <div className="p-3 electric-gradient rounded-xl electric-glow">
        <Icon className="w-8 h-8 text-background" />
      </div>
      <h1 className="text-gradient-electric fade-in-up">标题</h1>
    </div>
  </div>
</div>

// 带延迟的序列动画
{items.map((item, index) => (
  <div 
    key={item.id} 
    className="fade-in-up"
    style={{ animationDelay: `${index * 0.1}s` }}
  >
    {item.content}
  </div>
))}
```

## 最佳实践

1. **优先使用共享组件** - 从 `@/components/shared` 导入组件
2. **使用统一的间距类** - 避免使用Tailwind的原始间距类
3. **保持一致的卡片结构** - 使用 `card-electric` 和 `card-content-standard`
4. **统一的加载和空状态** - 使用 `LoadingState` 和 `EmptyState` 组件
5. **标准化表格** - 使用 `DataTable` 组件而非手写表格
6. **统一状态显示** - 使用 `StatusBadge` 组件显示状态
7. **使用动画增强体验** - 合理使用 `fade-in-up`、`interactive-hover` 等动画
8. **保持科技感设计** - 使用电力主题的光效和渐变

## 组件导入示例

```jsx
// 共享组件导入
import {
  PageHeader,
  DataTable,
  FilterPanel,
  MetricCard,
  StatusBadge,
  EmptyState,
  LoadingState
} from '@/components/shared'

// UI组件导入（限制使用）
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
```

## 检查清单

在开发新页面或修改现有页面时，请确保：

- [ ] 使用标准的页面布局结构
- [ ] 使用共享组件而非重复开发
- [ ] 使用统一的间距系统
- [ ] 使用 `card-electric` 而非shadcn/ui Card
- [ ] 使用 `StatusBadge` 显示状态
- [ ] 使用 `DataTable` 显示表格数据
- [ ] 使用 `LoadingState` 和 `EmptyState`
- [ ] 避免使用内联样式和硬编码颜色
- [ ] 确保响应式设计的一致性

## Landing页面导航结构

### 新的导航方式
Landing页面已从tab切换方式改为传统的多页面导航结构：

```
/landing           - 主页（Hero + 功能概览）
/landing/features  - 功能特色详解
/landing/architecture - 技术架构说明
/landing/progress  - 开发进度跟踪
/landing/demo      - 系统演示中心
```

### 页面设计标准
所有landing子页面都遵循统一的设计模式：

```jsx
// 标准头部导航
<header className="bg-background-card/80 backdrop-blur-md border-b border-border sticky top-0 z-50">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="flex justify-between items-center h-16">
      <Link href="/landing" className="flex items-center space-x-3 nav-link">
        <ArrowLeft className="w-5 h-5" />
        <span>返回首页</span>
      </Link>
      
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 electric-gradient rounded-lg flex items-center justify-center">
          <span className="text-background font-bold">⚡</span>
        </div>
        <h1 className="text-lg font-bold text-foreground">页面标题</h1>
      </div>

      <Link href="/login" className="btn-electric px-4 py-2 rounded-lg font-medium">
        登录系统
      </Link>
    </div>
  </div>
</header>
```

### 内容区域标准
- 使用`animated-background`作为页面容器背景
- 所有内容使用`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`容器
- 序列动画使用`fade-in-up`配合`animationDelay`
- 卡片使用`card-electric interactive-hover`

### 优势
1. **SEO友好** - 每个功能模块独立URL
2. **更好的导航体验** - 用户可以直接访问特定内容
3. **减少JavaScript负担** - 避免单页面大量内容加载
4. **便于分享** - 每个功能页面可以独立分享

遵循这些标准可以确保整个应用的视觉一致性和代码可维护性。