# PowerTrading 前端样式指南

## 概述

本文档定义了 PowerTrading 虚拟电厂管理系统的前端样式规范，确保整个应用的视觉一致性和可维护性。

## 设计系统架构

### 1. 技术栈
- **CSS 框架**: Tailwind CSS
- **组件库**: shadcn/ui
- **样式组织**: 模块化 CSS + 设计令牌
- **主题**: 电力科技暗色主题

### 2. 文件结构
```
frontend/src/styles/
├── components/
│   ├── index.css          # 组件样式入口
│   ├── layout.css         # 页面布局样式
│   ├── forms.css          # 表单组件样式
│   ├── navigation.css     # 导航组件样式
│   ├── charts.css         # 图表组件样式
│   └── feedback.css       # 反馈组件样式
├── utilities/
│   ├── animations.css     # 动画工具类
│   ├── spacing.css        # 间距工具类
│   └── typography.css     # 字体工具类
└── themes/
    └── variables.css      # 设计令牌变量
```

## 设计令牌系统

### 颜色系统

#### 背景色
```css
--background: #0a0e1a;           /* 主背景 */
--background-secondary: #0f1419; /* 次要背景 */
--background-tertiary: #1a1f2e;  /* 第三级背景 */
--background-card: #141b2d;      /* 卡片背景 */
--background-hover: #1e2a3a;     /* 悬停背景 */
```

#### 前景色
```css
--foreground: #e2e8f0;           /* 主文字 */
--foreground-secondary: #94a3b8; /* 次要文字 */
--foreground-muted: #64748b;     /* 弱化文字 */
```

#### 电力主题色
```css
--electric-blue: #00d4ff;        /* 主色调 */
--electric-cyan: #00ffff;        /* 辅助色 */
--electric-green: #00ff88;       /* 成功色 */
--electric-red: #ff4444;         /* 危险色 */
--electric-purple: #8844ff;      /* 强调色 */
```

#### 状态色
```css
--success: #10b981;              /* 成功 */
--warning: #f59e0b;              /* 警告 */
--error: #ef4444;                /* 错误 */
--info: #3b82f6;                 /* 信息 */
```

### 字体系统

#### 字体族
- **主字体**: Geist Sans
- **等宽字体**: Geist Mono

#### 字体大小
```css
--font-size-xs: 0.75rem;    /* 12px */
--font-size-sm: 0.875rem;   /* 14px */
--font-size-base: 1rem;     /* 16px */
--font-size-lg: 1.125rem;   /* 18px */
--font-size-xl: 1.25rem;    /* 20px */
--font-size-2xl: 1.5rem;    /* 24px */
--font-size-3xl: 1.875rem;  /* 30px */
--font-size-4xl: 2.25rem;   /* 36px */
```

#### 字重
```css
--font-weight-light: 300;
--font-weight-normal: 400;
--font-weight-medium: 500;
--font-weight-semibold: 600;
--font-weight-bold: 700;
```

### 间距系统
```css
--spacing-xs: 0.25rem;   /* 4px */
--spacing-sm: 0.5rem;    /* 8px */
--spacing-md: 1rem;      /* 16px */
--spacing-lg: 1.5rem;    /* 24px */
--spacing-xl: 2rem;      /* 32px */
--spacing-2xl: 3rem;     /* 48px */
--spacing-3xl: 4rem;     /* 64px */
```

## 组件样式规范

### 页面布局

#### 页面容器
```tsx
<div className="page-container">
  <div className="page-content">
    <div className="page-header">
      <h1 className="page-title">页面标题</h1>
      <p className="page-subtitle">页面描述</p>
    </div>
    {/* 页面内容 */}
  </div>
</div>
```

#### 卡片网格
```tsx
<div className="card-grid card-grid-2">  {/* 2列网格 */}
  <Card>内容1</Card>
  <Card>内容2</Card>
</div>
```

### 按钮组件

#### 基础按钮
```tsx
<Button variant="default">默认按钮</Button>
<Button variant="electric">电力主题按钮</Button>
<Button variant="power">电源按钮</Button>
<Button variant="danger">危险按钮</Button>
```

#### 自定义按钮样式
```tsx
<button className="btn-electric">电力渐变按钮</button>
<button className="btn-ghost-electric">电力幽灵按钮</button>
```

### 表单组件

#### 输入框
```tsx
<input className="input-base" />
<input className="input-base input-error" />  {/* 错误状态 */}
<input className="input-base input-success" /> {/* 成功状态 */}
```

#### 表单布局
```tsx
<div className="form-container">
  <div className="form-group">
    <label className="form-label">标签</label>
    <input className="input-base" />
    <p className="form-message form-message-error">错误信息</p>
  </div>
</div>
```

### 导航组件

#### 标签页
```tsx
<div className="tabs">
  <nav className="tabs-list">
    <button className="tab-item tab-active">活跃标签</button>
    <button className="tab-item tab-inactive">非活跃标签</button>
  </nav>
</div>
```

#### 面包屑
```tsx
<nav className="breadcrumb">
  <span className="breadcrumb-item">
    <a href="#" className="breadcrumb-link">首页</a>
  </span>
  <span className="breadcrumb-separator">/</span>
  <span className="breadcrumb-current">当前页</span>
</nav>
```

### 图表组件

#### 图表容器
```tsx
<div className="chart-container">
  <div className="chart-header">
    <h3 className="chart-title">图表标题</h3>
    <div className="chart-actions">
      {/* 图表操作按钮 */}
    </div>
  </div>
  <div className="chart-content">
    {/* 图表内容 */}
  </div>
</div>
```

#### 指标卡片
```tsx
<div className="metric-card">
  <div className="metric-header">
    <span className="metric-title">指标名称</span>
    <div className="metric-trend metric-trend-up">
      <TrendingUp className="w-4 h-4" />
    </div>
  </div>
  <div className="metric-value">123.45</div>
  <div className="metric-change text-status-success">+5.2%</div>
</div>
```

## 工具类使用规范

### 颜色类
```css
.text-primary          /* 主文字颜色 */
.text-secondary        /* 次要文字颜色 */
.text-muted           /* 弱化文字颜色 */
.text-electric        /* 电力主题色 */
.text-success         /* 成功色 */
.text-warning         /* 警告色 */
.text-error           /* 错误色 */
```

### 间距类
```css
.p-xs, .p-sm, .p-md, .p-lg, .p-xl    /* 内边距 */
.m-xs, .m-sm, .m-md, .m-lg, .m-xl    /* 外边距 */
.gap-xs, .gap-sm, .gap-md, .gap-lg   /* 网格间距 */
```

### 动画类
```css
.animate-fade-in      /* 淡入动画 */
.animate-slide-up     /* 上滑动画 */
.hover-lift          /* 悬停上升 */
.hover-glow          /* 悬停发光 */
.pulse-glow          /* 脉冲发光 */
```

## 响应式设计

### 断点系统
```css
xs: 475px
sm: 640px
md: 768px
lg: 1024px
xl: 1280px
2xl: 1536px
```

### 响应式工具类
```css
.mobile-only         /* 仅移动端显示 */
.desktop-only        /* 仅桌面端显示 */
.tablet-only         /* 仅平板端显示 */
```

## 最佳实践

### 1. 颜色使用
- ✅ 使用设计令牌: `text-foreground`
- ❌ 硬编码颜色: `text-gray-900`

### 2. 间距使用
- ✅ 使用语义化类: `page-content`
- ❌ 硬编码间距: `p-6 space-y-6`

### 3. 组件组合
- ✅ 使用预定义组件类: `card-grid card-grid-2`
- ❌ 重复定义布局: `grid grid-cols-1 lg:grid-cols-2 gap-6`

### 4. 动画效果
- ✅ 使用预定义动画: `hover-lift`
- ❌ 内联动画样式: `hover:transform hover:-translate-y-1`

## 开发规范

### 1. 新增样式
- 优先使用现有的设计令牌和工具类
- 新增样式应添加到相应的模块文件中
- 遵循 BEM 命名规范或语义化命名
- 所有组件样式必须包装在 `@layer components` 中

### 2. 样式维护
- 定期检查和清理未使用的样式
- 保持样式文件的模块化和可读性
- 及时更新文档和示例
- 避免重复定义CSS变量

### 3. 性能优化
- 避免深层嵌套选择器
- 使用 CSS 变量提高可维护性
- 合理使用 Tailwind 的 purge 功能
- 使用自定义动画类而非循环引用

### 4. 动画规范
- 使用预定义的动画类：`animate-fade-in`、`animate-slide-up` 等
- 自定义动画应在 `tailwind.config.ts` 中定义
- 避免在CSS中使用 `@apply animate-*` 循环引用

### 5. 颜色系统
- 使用设计令牌变量：`var(--electric-blue)` 而非硬编码颜色
- 在 Tailwind 配置中映射CSS变量到Tailwind类
- 保持颜色系统的一致性

## 常见问题

### Q: 如何添加新的颜色？
A: 在 `globals.css` 中添加 CSS 变量，然后在 `tailwind.config.ts` 中映射到 Tailwind 主题。

### Q: 如何创建自定义组件样式？
A: 在 `src/styles/components/` 目录下创建新的 CSS 文件，并在 `index.css` 中导入。

### Q: 如何确保样式的一致性？
A: 使用预定义的组件类和工具类，避免硬编码样式值。

## CSS修复记录

### 2024年修复内容

#### 阶段一：紧急修复（解决构建错误）
- ✅ 修复 `animations.css` 中的循环引用问题
- ✅ 在 `tailwind.config.ts` 中添加自定义动画定义
- ✅ 解决构建时的CSS错误

#### 阶段二：结构优化（提高维护性）
- ✅ 清理 `globals.css` 中的重复CSS变量定义
- ✅ 为所有CSS文件添加 `@layer components` 包装
- ✅ 统一CSS变量命名和使用

#### 阶段三：质量提升（优化和完善）
- ✅ 优化响应式设计的一致性
- ✅ 完善CSS文档和最佳实践
- ✅ 建立完整的设计系统规范

### 修复后的改进

1. **构建稳定性**：消除了所有CSS构建错误
2. **代码维护性**：统一了CSS结构和命名规范
3. **性能优化**：减少了重复定义和无效样式
4. **开发体验**：完善了文档和使用指南

---

*本文档会随着项目发展持续更新，请定期查看最新版本。*
