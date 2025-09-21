# UI 审计与优化计划

## 目标
- 建立统一的主题令牌与样式用法，消除预设色、魔法间距、重复排版方式。
- 提升一致性（颜色、间距、字体、组件状态）、可访问性（A11y）与性能（包体、交互流畅）。
- 在不破坏功能的前提下，分阶段、低风险推进，保持可回滚与可验证。

## 现状摘要
- 主题：`src/styles/theme/electric-theme.css` 已定义完整 `--color-*` 语义令牌，且提供 `.light` 轻量主题令牌（由 `ThemeProvider` 切换 `html.dark/html.light` 生效）。
- 用法：多数页面和组件已使用令牌化类，但仍存在预设色（如 `text-gray-*`、`bg-white`）、以及混合间距（`p-6` vs `p-spacing-lg`）。未发现仍在使用的旧变量 `var(--electric-*)/var(--status-*)`。
- 组件：`Input/Select/Textarea/Button/Badge/Progress` 等基础件已统一为令牌化样式；未发现 shadcn 遗留类（如 `border-input`、`ring-ring`、`bg-popover`）。
- 页面：部分页面（如市场数据、策略模板、预测模型等）仍有白底/灰阶风格，与主题不一致；新改造页面（如数据统计）已对齐。
- 可访问性：布局中已提供跳过链接与 `aria-live`（布局与通知中心均有）；键盘可达性、弹窗焦点陷阱与 landmark 语义仍有加强空间。
- 性能：图表等组件按需动态引入；首载 vendors 待持续优化与包拆分评估。

## 总体原则
- 颜色：仅使用主题令牌类（`text-foreground*`、`text-electric-*`、`text-status-*`、`bg-background*`、`border-border`）。禁用预设色与十六进制直写。
- 间距：组件内部使用 `p-spacing-*` 和 `.button-*/.input-*` 尺寸；页面容器优先 `card-electric/card-content-standard` 等组合类。
- 排版：标题统一为 `text-heading-1/2/3/4`，正文 `text-body`、说明 `text-body-small`、注解 `text-caption`。
- 组件态：禁用态、悬浮态、焦点态遵循统一的边框/背景/阴影/环。
- 可访问性：所有可交互元素可通过键盘操作，状态变化可被读屏识别。

## 分阶段计划（建议 2–4 周）
1) 设计令牌与语义统一（第1周）
- 完整梳理并冻结变量命名：统一为 `--color-*` 系列；移除历史别名。
- 输出颜色映射清单（预设色 -> 令牌类）。
- 为浅色主题提供占位令牌（先与暗色同值，待视觉稿更新）。

2) 组件层标准化（第1–2周）
- 统一基础组件的边框、背景、焦点环、占位符、禁用态、悬浮态。
- 新增/完善全局表单错误态、进度条、徽章的令牌化样式。

3) 页面层令牌化（第2–3周）
- 批量将白底/灰阶样式迁移为主题变量；统一卡片容器、表格、分组块样式。
- 将标题、正文与间距改造为统一类。

4) 可访问性与交互细节（第3–4周）
- 增加 `aria-live`、语义 landmark、键盘导航、跳过链接、减少动画支持。
- 统一加载骨架、空状态、错误状态风格。

5) 性能优化（滚动进行）
- 检查 vendors 拆分、图标/组件按需引入、图片优化、减少重排动画。

## 待办清单（按模块）

### A. 主题与令牌
- [x] 在 `src/styles/theme/electric-theme.css` 中补充 `.light` 令牌占位，`ThemeProvider` 切换 `html.dark/html.light` 已生效。
- [x] 全局搜索并替换历史变量：`var(--electric-*)` / `var(--status-*)` -> `var(--color-*)`（当前代码未检出旧变量，视为已清零）。
- [x] 输出颜色映射表，约束仅允许的颜色类清单（见下方“颜色映射清单”扩展）。

### B. 颜色一致性整改
- [x] 迁移预设色与白底：`text-gray-*`、`bg-white`、`border-gray-*` 等 → 令牌类（已覆盖 `MarketDataViewer`、`UnitDataViewer`、`StrategyTemplates`、`RealtimeMarketSummary`、`SystemMonitoring`、`Prediction Models`、`Market Analysis`、`Settlement Deviation`、`Zhejiang Integration`、`VPP Rating`、`System Optimization`、`Admin Logs`、`Data Export`）。
- [x] 工具函数颜色统一：`RealtimeMarketSummary`、`SystemMonitoring` 等状态映射改为 `text-status-*` 与半透明背景系列。
- [x] 页面块级容器统一：改造相关页面为 `bg-background-card border border-border rounded-lg p-spacing-lg shadow-card` 或 `card-electric` 组合类。

### C. 间距与排版
- [x] 页面/卡片/表单的间距统一为 `p-spacing-*`/`mt|mb-spacing-*` 等令牌工具类（已覆盖上述优先页面）。
- [x] 标题/正文统一为 `text-heading-*`、`text-body`、`text-body-small`、`text-caption`（已在相关组件替换）。

### D. 组件层整改
- [x] 核对 `Input/Select/Textarea/Button/Badge/Progress` 已全面令牌化（边框、背景、占位、焦点）。
- [x] shadcn 遗留类清理：未检出 `border-input`、`ring-ring`、`bg-popover`、`text-popover-foreground`。
- [x] `Button` 明确 `type` 默认值并支持 `loading` 态的 `aria-busy`（`src/components/ui/button.tsx`）。
- [x] `Select` 菜单项聚焦态/禁用态已采用 `bg-background-hover`/`text-foreground`（`src/components/ui/select.tsx`）。

### E. 页面层落地（优先页面）
- [x] 数据统计：`src/components/data/DataStatistics.tsx` 已完成令牌化示范。
- [x] 实时市场概览：`src/components/dashboard/RealtimeMarketSummary.tsx` 状态徽章与颜色全面迁移为 `text-status-*` 与半透明背景；方法改为令牌输出。
- [x] 系统监控：`src/components/system/SystemMonitoring.tsx` 指标卡与建议区颜色统一为电力/状态令牌，移除直接色值。
- [x] 市场数据与机组视图：
  - `src/components/data/MarketDataViewer.tsx`：已替换 `bg-white`、`text-gray-*`、`border-gray-*`、`focus:ring-blue-500` 为令牌类；表格分隔与悬浮态统一。
  - `src/components/data/UnitDataViewer.tsx`：已替换 `text-gray-600 bg-gray-100` 等为令牌；统计卡数值颜色统一。
- [x] 策略模板：`src/components/trading/StrategyTemplates.tsx` 已替换 `bg-white text-gray-*` 与按钮色为令牌化；状态徽章采用电力/状态令牌。
- [x] 预测模型：`src/app/prediction/models/page.tsx` 已替换 `text-gray-300/400`、`hover:bg-gray-800/50` 等为令牌，统一图标与聚焦/加载视觉为电力令牌。
- [x] 登录/认证页：沿用现有统一表单样式与卡片风格（已符合令牌规范）。

### F. 可访问性（A11y）
- [x] 在布局中加入 landmark：`<main>` 已存在，新增 `<footer role="contentinfo">`；头部与导航通过 `Layout` 的 `Header/Sidebar` 提供，整体具备语义区域与跳过链接。
- [x] Toast/通知：布局与通知中心提供 `aria-live` 容器，通知关闭按钮含 `aria-label`（`NotificationCenter`）。
- [x] 键盘导航：`Header` 的主题/用户菜单支持 Escape 关闭、onBlur 关闭与 `aria-haspopup/expanded/controls`；键盘初始聚焦已处理。
- [x] 减少动画：在 `prefers-reduced-motion` 下关闭动效（`animations.css` 已支持），组件级动画已受控。

### G. 性能与动态加载
- [x] vendors 拆分（图标/图表等已拆分），`next.config.ts` 已启用 `optimizePackageImports`（lucide-react/echarts/zustand/next-auth）。
- [x] 大型块（表格/图表/面板）维持 `next/dynamic ssr:false` + 骨架屏（保持现状，未回归）。
- [x] 图片与背景效果：使用 `next/image` 与合适 `formats/sizes`，阴影/模糊开销受控。

## 文件级改动建议（样例映射）
- 预设色 → 令牌类（示例）：
  - `text-gray-500` → `text-foreground-muted`
  - `text-gray-400` → `text-foreground-muted`
  - `text-gray-300` → `text-foreground-secondary` 或 `text-foreground-muted`
  - `text-green-600` → `text-status-success`
  - `text-yellow-600` → `text-status-warning`
  - `text-red-600` → `text-status-error`
  - `bg-white` → `bg-background-card`
  - `bg-gray-100` → `bg-background-tertiary`
  - `border-gray-200` → `border-border`
  - `border-gray-300/600` → `border-border`
  - `focus:ring-blue-500` → `focus:ring-electric-blue`
- 历史变量 → 新令牌：
  - `var(--electric-blue)` → `var(--color-electric-blue)`
  - `var(--status-warning)` → `var(--color-status-warning)`

## 颜色映射清单（扩展建议）
- 状态色：统一使用 `text-status-{success|warning|error|info}` 与对应半透明背景（如 `bg-status-success/15`）和边框（如 `border-status-success/30`）。
- 品牌电力色：强调信息可用 `text-electric-{blue|cyan|green|orange|purple}`；卡片/分隔/背景保持 `bg-background-*` 与 `border-border`。
- 灰阶→令牌：
  - 正文：`text-gray-900` → `text-foreground`
  - 次要：`text-gray-700/600/500/400` → `text-foreground-secondary`/`text-foreground-muted`
  - 边框：`border-gray-200/300/600` → `border-border`
  - 背景：`bg-gray-50/100` → `bg-background-tertiary`

## 已整改（优先模块）
- `src/components/data/MarketDataViewer.tsx`：表格、控件与容器全面令牌化，已移除灰阶/白底/蓝色聚焦环。
- `src/components/data/UnitDataViewer.tsx`：状态徽章/统计卡颜色与间距统一为令牌。
- `src/components/trading/StrategyTemplates.tsx`：卡片、按钮、徽章与空状态令牌化。
- `src/components/dashboard/RealtimeMarketSummary.tsx`：风险与机组状态徽章改为 `text-status-*` + 半透明背景。
- `src/components/system/SystemMonitoring.tsx`：指标卡与建议面板去直接色值，改用电力/状态令牌。
- `src/app/prediction/models/page.tsx`：统计/列表/训练/性能模块全部令牌化与排版统一。
- `src/app/market/analysis/page.tsx`：分析页标签、标题与指标颜色令牌化；趋势/波动状态改为 `text-status-*`/电力色。
- `src/app/settlement/deviation/page.tsx`：选择器与表格分隔线令牌化；指标与行内增减颜色令牌化；加载态改为电力色。
- `src/app/system/zhejiang/page.tsx`：统计卡、服务状态与数据同步区文案与图标颜色令牌化；提示文本改为 `text-foreground-muted`。
- `src/app/virtual-power-plant/rating/page.tsx`：列表、维度说明与统计区的灰阶文字统一令牌化；表头文字色为 `text-foreground-secondary`。
- `src/app/system/optimization/page.tsx`：统计与优化建议的说明文字统一令牌化；小圆点色从白色改为卡片色。
- `src/app/data/export/page.tsx`：选择控件/分隔线/进度条统一令牌化，hover 状态使用 `bg-background-hover`。
- `src/app/admin/logs/page.tsx`：切换圆点从白底改为卡片色，兼容深浅主题。

说明：其余零星页面若后续发现硬编码样式，将按相同策略快速对齐。

## 验收标准
- 视觉一致性：同类组件/页面块的配色、间距、排版一致；浅色/深色主题切换后可读性与对比度满足 AA。
- 可访问性：关键流程全键盘可达；读屏能感知动态状态；动效对弱动效用户自动降级。
- 性能：首载 JS 不回归，关键路径组件按需加载；交互动画不产生明显卡顿。

## 里程碑与跟踪
- 里程碑1：主题与组件层整改完成（1–2周）
- 里程碑2：三大页面群落地（仪表盘/数据/系统）（第3周）
- 里程碑3：A11y 与性能收尾（第4周）
- 每个任务以 MR 细分，附对比截图与可访问性检查结果（可使用 Lighthouse/axe）。

---
注：本计划已在以下文件完成示范性改造，可作为对齐参考：
- `src/components/data/DataStatistics.tsx`
- `src/components/ui/select.tsx`
- `src/components/ui/textarea.tsx`
- `src/lib/utils.ts`
- `src/styles/components/charts.css`
- `src/styles/utilities/animations.css`
