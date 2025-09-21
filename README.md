# 浙江省电力交易辅助系统

一个现代化的电力交易辅助系统，为浙江省电力市场参与者提供智能报价决策、风险管理和结算核验功能。

## 🚀 项目概述

本系统采用前后端分离架构，基于 Next.js 和 FastAPI 构建，支持实时数据处理、智能报价优化和全面的风险管理。

### 核心功能

- **📊 实时仪表盘**: 市场概览、风险监控、收益分析
- **💰 报价管理**: 智能策略优化、分段报价、历史记录
- **📋 结算中心**: 自动核算、财务报表、偏差分析
- **📈 数据管理**: 市场数据、机组信息、导出功能
- **🔐 用户认证**: 角色权限、会话管理、安全控制

### 技术特色

- **🎯 动态数据模拟**: 完整的市场数据模拟系统，支持多种场景
- **⚡ 实时数据推送**: WebSocket 实时通信，毫秒级数据更新
- **🛡️ 多层安全防护**: JWT 认证、角色权限、数据加密
- **📱 响应式设计**: 支持桌面端和移动端访问
- **🔄 微服务架构**: 模块化设计，易于扩展和维护

## 🏗️ 技术架构

### 前端技术栈
- **框架**: Next.js 14 + React 18 + TypeScript
- **样式**: Tailwind CSS
- **状态管理**: Zustand
- **图表**: ECharts
- **认证**: NextAuth.js
- **实时通信**: Socket.IO Client

### 后端技术栈
- **框架**: FastAPI + Python 3.9+
- **数据库**: PostgreSQL + InfluxDB + Redis
- **认证**: JWT + OAuth2
- **异步任务**: Celery
- **API 文档**: OpenAPI/Swagger

### 数据存储
- **PostgreSQL**: 用户、权限、交易记录等结构化数据
- **InfluxDB**: 市场价格、机组出力等时序数据
- **Redis**: 缓存、会话、实时数据

## 🚀 快速开始

### 环境要求

- Node.js 18+
- Python 3.9+
- PostgreSQL 13+
- Redis 6+
- InfluxDB 2.0+

### 安装步骤

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd PowerTrading
   ```

2. **配置环境变量**
   ```bash
   cp .env.example .env
   # 编辑 .env 文件，填入实际配置
   ```

3. **使用启动脚本（推荐）**
   ```bash
   # 一键启动前后端服务
   ./start-dev.sh
   ```

4. **手动启动服务**

   **启动后端服务：**
   ```bash
   cd backend
   # 使用 UV（推荐）
   uv sync
   uv run python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

   # 或使用 pip
   pip install -r requirements.txt
   python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

   **启动前端服务：**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. **访问应用**
   - 前端: http://localhost:3000
   - 后端 API: http://localhost:8000
   - API 文档: http://localhost:8000/docs

### 默认账户

| 用户名 | 密码 | 角色 | 权限 |
|--------|------|------|------|
| admin | password | 管理员 | 所有权限 |
| trader | password | 交易员 | 读写权限 |
| viewer | password | 观察员 | 只读权限 |

## 📁 项目结构

```
PowerTrading/
├── frontend/                 # Next.js 前端应用
│   ├── src/
│   │   ├── app/             # App Router 页面
│   │   ├── components/      # 可复用组件
│   │   ├── lib/            # 工具函数和配置
│   │   ├── hooks/          # 自定义 React Hooks
│   │   └── types/          # TypeScript 类型定义
│   └── package.json
├── backend/                 # FastAPI 后端服务
│   ├── app/
│   │   ├── api/            # API 路由
│   │   ├── core/           # 核心配置
│   │   ├── models/         # 数据模型
│   │   ├── services/       # 业务逻辑服务
│   │   └── main.py         # 应用入口
│   └── requirements.txt
├── shared/                  # 共享配置和文档
├── .env.example            # 环境变量模板
├── README.md               # 项目说明
├── PLAN.md                 # 开发计划
└── RPD.md                  # 需求文档
```

## 🔧 开发指南

### API 接口

系统提供完整的 RESTful API 和 WebSocket 接口：

- **认证接口**: `/api/auth/*`
- **仪表盘**: `/api/dashboard`
- **交易管理**: `/api/trading/*`
- **结算中心**: `/api/settlement/*`
- **数据管理**: `/api/data/*`
- **实时数据**: `/ws/realtime`

### 数据模拟

系统内置完整的数据模拟器，支持：

- **市场价格模拟**: 基于正弦波 + 随机波动
- **机组状态模拟**: 运行状态、出力调整、故障模拟
- **交易结果模拟**: 出清计算、收益分析
- **场景切换**: 正常、波动、危机、恢复

### 实时数据推送

WebSocket 支持多种消息类型：

- `market_update`: 市场价格更新（每5秒）
- `unit_status`: 机组状态变化（每30秒）
- `risk_alert`: 风险告警（实时触发）
- `trading_result`: 交易结果更新（每5分钟）

**WebSocket 连接地址：** `ws://localhost:8000/ws/realtime`

**特性：**
- 自动重连机制（指数退避算法）
- 心跳检测（30秒间隔）
- 错误处理和状态管理
- 支持多种消息类型

## 🧪 测试

### 后端测试
```bash
cd backend
pytest
```

### 前端测试
```bash
cd frontend
npm test
```

## 🔧 故障排除

### 常见问题

**1. WebSocket 连接失败**
- 确保后端服务已启动（端口 8000）
- 检查防火墙设置
- 验证环境变量 `NEXT_PUBLIC_WS_URL` 配置

**2. HTTP 431 错误（请求头过大）**
- 检查请求头大小
- 清除浏览器缓存和 Cookie
- 确保 API 请求配置正确

**3. 依赖安装失败**
- 使用 UV 包管理器：`uv sync`
- 或使用传统方式：`pip install -r requirements.txt`
- 检查 Python 版本（需要 3.11+）

**4. 前端编译错误**
- 删除 `node_modules` 重新安装：`rm -rf node_modules && npm install`
- 检查 Node.js 版本（需要 18+）
- 确保环境变量配置正确

**5. 数据库连接问题**
- 检查数据库服务状态
- 验证连接字符串配置
- 确保网络连接正常

### 日志查看

**后端日志：**
```bash
cd backend
uv run python -m uvicorn app.main:app --log-level debug
```

**前端日志：**
- 浏览器开发者工具 Console
- Network 标签页查看 API 请求

## 📊 性能指标

- **API 响应时间**: < 200ms (95th percentile)
- **WebSocket 延迟**: < 100ms
- **页面加载时间**: < 2s (首屏)
- **数据查询**: < 500ms (复杂查询)
- **缓存命中率**: > 90%
- **系统可用率**: > 99.9%

## 🔒 安全特性

- **身份认证**: JWT + OAuth2 双重认证
- **权限控制**: 基于角色的访问控制 (RBAC)
- **数据加密**: 传输加密 + 存储加密
- **审计日志**: 完整的操作记录和追踪
- **防护机制**: CORS、限流、SQL 注入防护

## 📈 监控和日志

- **应用监控**: 性能指标、错误追踪
- **业务监控**: 交易量、收益分析、风险指标
- **日志管理**: 结构化日志、集中收集
- **告警通知**: 多级别告警、多渠道通知

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 📞 联系我们

- 项目维护者: 开发团队
- 邮箱: dev@powertrading.com
- 文档: [项目文档](./shared/docs/)

---

**浙江省电力交易辅助系统** - 让电力交易更智能、更高效、更安全
