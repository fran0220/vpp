# Tailwind CSS v4 主题标准化方案（V4 Theme Spec & Action Plan）

## 目标
- 全面采用 Tailwind v4 的 @theme 与设计令牌（Design Tokens）理念，统一颜色、排版、间距、阴影、动效、断点与组件语义角色。
- 建立“语义别名层 + 角色层 + 具体色阶”的三层映射，确保主题可扩展（浅色/深色/高对比/品牌切换）。
- 以最小侵入方式改造现有组件，保持视觉不回归，方便后续多主题与可访问性提升。

## 范围
- 主题源：`src/styles/theme/electric-theme.css`
- 工具/组合类：`src/styles/utilities/*.css`、`src/app/globals.css`
- 组件与页面：`src/components/**`、`src/app/**`

## 设计令牌结构（@theme 与自定义属性）
以下变量均在 `@theme` 中定义（Tailwind v4 会自动导出到 `:root`），`.light` 内提供浅色映射。

1) 颜色（OKLCH 色阶 + 语义别名 + 角色）
- 基础电力主题色（已存在）：`--color-electric-*`
- 状态色（已存在）：`--color-status-{success|warning|error|info}`
- 语义别名层（新增）：
  - `--color-primary`（默认电力蓝）
  - `--color-secondary`（默认电力青）
  - `--color-accent`（默认电力紫/橙按场景）
- 文本/表面/边框角色（新增，映射到现有 background/foreground 系统）：
  - 文本：`--text-primary`、`--text-secondary`、`--text-muted`
  - 表面：`--surface-background`、`--surface-secondary`、`--surface-tertiary`、`--surface-card`、`--surface-hover`
  - 边框：`--border-default`、`--border-light`

2) 阴影/圆角/描边/时序（新增/加强）
- 阴影：`--shadow-sm/md/lg/xl`、`--shadow-card`、`--shadow-electric-*`
- 圆角：`--radius-none/sm/md/lg/xl/2xl/full`
- 描边宽度：`--border-1/2/3`
- 过渡曲线/时长：`--ease-fluid/snappy`、`--duration-fast/normal/slow`、`--delay-*`

3) 聚焦环与交互（新增）
- `--ring-color`、`--ring-offset`、`--ring-width`
- 交互角色：
  - 主按钮：`--interactive-primary-bg/fg/border`
  - 幽灵按钮：`--interactive-ghost-bg/fg/border`
  - 描边按钮：`--interactive-outline-bg/fg/border`

4) 断点与容器（加强）
- 断点（已存在）：`--breakpoint-*`
- 容器：`--container-narrow`、`--container-wide`

5) 动态主题与可访问性
- `.dark/.light` 切换逻辑由 `ThemeProvider` 负责（已具备）；
- `color-scheme` 与 `prefers-reduced-motion` 已支持，继续保持。

## 工具/组合类约定
- Focus Ring：统一使用 `.focus-ring`（保持现实现状，后续逐步换为变量驱动）。
- 容器/卡片：`.card-electric` + `.card-content-standard` 维持；内部色/边框/阴影取变量。
- 标题/正文：`text-heading-*`、`text-body`、`text-body-small`、`text-caption` 继续使用，其内部实现用变量化色/字重/行高。
- 悬浮/透明度：半透明统一约定 `bg-*-opacity` 映射到固定的 10/15/20/40/50 透明度配方（后续通过 color-mix 或 OKLCH 推导）。

## 组件语义角色映射（关键组件）
- Button：variant→`--interactive-*`（primary/ghost/outline），hover/active/focus 统一用 `--ring-*` 与阴影变量。
- Input/Select/Textarea：`--surface-card` + `--border-default` + `--text-primary/placeholder`；focus ring 与 hover 边框保持一致配方。
- Badge/Tag：`--color-status-*` 与 `--color-primary/*accent` 作为前景/背景（半透明）配对。
- Progress/Alert/Toast：状态色 + 统一密度/圆角/阴影；Toast 容器 `aria-live` 保持。

## 数据可视化（建议）
- 定义 `--chart-series-1..N`、`--chart-grid`、`--chart-bg`；图表组件统一取变量，提升对比度与一致性。

## 实施计划（2–4 周）
1) 主题令牌与别名/角色（第1周）
- 在 `electric-theme.css` 中新增语义别名与角色变量；补齐 ring/容器/时序变量。
- 输出颜色映射清单（OKLCH/电力/状态 → 别名/角色）。

2) 工具与组合类变量化（第1–2周）
- 将 `focus-ring`、`card-content-standard`、排版类内部实现替换为变量引用（不改外部 API）。
- 为 Hover/透明度/阴影提供统一类组合。

3) 组件标准化（第2–3周）
- Button/Input/Select/Textarea/Badge/Progress/Alert/Toast 等组件统一取“角色变量”。
- 表单与表格容器、面板组件统一边框/阴影/间距。

4) 页面全面梳理（第3–4周）
- 逐页核对：仪表盘/数据/系统/对接/交易/预测/认证等页面，替换直写色与散落 ring/hover 配方。
- 图表配色改用 `--chart-*`。

5) A11y 与性能（滚动进行）
- 键盘可达性、landmarks、aria 属性保持与补强；
- 分包与按需加载策略保持，避免回归。

## 待办清单（按模块）

### A. 主题源（electric-theme.css）
- [x] 新增语义别名与角色变量（colors/text/surface/border/interactive）。
- [x] 新增 ring/容器/时序/透明度等辅助变量。
- [x] 补齐 `.light` 的变量映射。

### B. 工具与组合类
- [x] `focus-ring` 内部参数对齐到 `--ring-*`（基于 box-shadow 变量实现）。
- [x] 标题/正文类内部统一用 `--text-*` 与字重/行高变量（现有实现已变量化）。
- [x] 卡片/段落/分组组合类引用 `--surface-*`、`--border-*`、`--shadow-*`（现有实现已变量化）。

### C. 组件层
- [x] Button 变体映射到 `--interactive-*`（新增 `.btn-semantic-*` 并接入变体）。
- [x] Input/Select/Textarea 占位符/禁用/焦点统一（接入 `focus-ring` 与变量化边框）。
- [x] Badge/Tag/Alert/Toast 的状态/边框/背景半透明 & 焦点 ring 统一（Badge/Toast 已接入；其余组件已用令牌化样式）。

### D. 图表
- [x] 定义 `--chart-*` 系列变量；在 `BaseChart` 注入默认 `color` 以复用 CSS 变量配色。

### E. 页面层（滚动清理）
- [x] 审查零散预设色与 focus ring，替换为变量/令牌类（已完成本仓库前端目录的清理与验证）。

## 文件级映射（示例）
- 色彩别名：
  - `--color-primary` → `--color-electric-blue`
  - `--text-primary` → `--color-foreground`，`--text-secondary` → `--color-foreground-secondary`，`--text-muted` → `--color-foreground-muted`
- 表面角色：
  - `--surface-card` → `--color-background-card`，`--surface-hover` → `--color-background-hover`
- Ring：
  - `--ring-color` → `--color-electric-blue`，`--ring-offset` → `2px`，`--ring-width` → `2px`

## 验收标准
- 视觉一致：色、间距、阴影、ring 配方在组件/页面间保持一致；深浅主题下 AA 对比度达标。
- 代码一致：组件内部仅从“语义别名/角色变量”取色，不直接绑定具体色阶；工具/组合类变量化。
- 可访问性：键盘可达、焦点可见、区域语义化完整；动效可降级。
- 性能：构建/分包/按需加载策略无回归。

## 跟踪与 MR 规范
- 每个模块独立 MR，附：变更说明、前后截图、A11y 检查结果与回滚策略。
- 统一在本文件更新勾选项，保持“可追溯 + 可度量”。
