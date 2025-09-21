# PowerTrading Backend

浙江省虚拟电厂运营管理系统 - 后端服务

## 项目简介

PowerTrading Backend 是一个基于 FastAPI 的现代化电力交易管理系统后端服务，专为浙江省虚拟电厂运营管理而设计。

## 主要功能

- 🏭 虚拟电厂运营管理
- 📊 实时市场数据监控
- 💰 智能报价策略优化
- 🔍 风险评估与控制
- 📈 收益分析与预测
- 🔐 用户认证与权限管理
- 📋 数据导出与报告生成

## 技术栈

- **Web框架**: FastAPI 0.104.1
- **数据库**: PostgreSQL + InfluxDB + Redis
- **认证**: JWT + OAuth2
- **实时通信**: WebSocket + Redis Pub/Sub
- **消息队列**: NATS.io
- **数据处理**: Pandas + NumPy + Scikit-learn
- **API文档**: OpenAPI/Swagger

## 快速开始

### 环境要求

- Python 3.11+
- UV (推荐的包管理器)
- PostgreSQL
- Redis
- InfluxDB

### 安装依赖

```bash
# 使用 UV 安装依赖
uv sync

# 或使用 pip
pip install -r requirements.txt
```

### 环境配置

```bash
# 复制环境配置文件
cp .env.example .env

# 编辑配置文件
vim .env
```

### 启动服务

```bash
# 使用 UV 启动
uv run python -m app.main

# 或直接启动
python -m app.main
```

## API 文档

启动服务后访问：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 项目结构

```
backend/
├── app/
│   ├── api/           # API 路由
│   ├── core/          # 核心配置
│   ├── models/        # 数据模型
│   ├── services/      # 业务服务
│   └── utils/         # 工具函数
├── tests/             # 测试文件
├── logs/              # 日志文件
└── requirements.txt   # 依赖列表
```

## 开发指南

### 代码规范

```bash
# 代码格式化
uv run black .

# 导入排序
uv run isort .

# 代码检查
uv run flake8 .
```

### 运行测试

```bash
uv run pytest
```

## 部署

### Docker 部署

```bash
# 构建镜像
docker build -t powertrading-backend .

# 运行容器
docker run -p 8000:8000 powertrading-backend
```

## 许可证

MIT License

## 联系方式

- 项目主页: https://github.com/powertrading/backend
- 问题反馈: https://github.com/powertrading/backend/issues
