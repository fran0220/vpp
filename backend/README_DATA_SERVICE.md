# 虚拟电厂数据服务架构

## 概述

本项目实现了一个完整的虚拟电厂数据服务架构，包括实时数据生成、时序数据存储和历史数据查询功能。

## 架构设计

### 数据流架构

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   数据生成器     │───▶│   时序数据库      │───▶│   API服务       │
│ (独立守护进程)   │    │   (InfluxDB)     │    │  (FastAPI)      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   配置数据库     │    │   数据聚合       │    │   前端界面      │
│ (PostgreSQL)    │    │   实时计算       │    │   (Next.js)     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### 数据库分工

1. **PostgreSQL**: 存储配置数据和元数据
   - 虚拟电厂配置
   - 电站基本信息
   - 用户和权限
   - 系统配置

2. **InfluxDB**: 存储时序数据
   - 电站实时运行数据
   - 虚拟电厂聚合数据
   - 市场数据
   - 历史趋势数据

3. **Redis**: 缓存和会话管理
   - API响应缓存
   - 用户会话
   - 实时数据缓存

## 核心组件

### 1. 数据生成守护进程 (`data_generator_daemon.py`)

**功能**:
- 独立运行的后台服务
- 持续生成虚拟电厂和电站的模拟数据
- 支持多种电站类型（火电、风电、光伏、水电、储能）
- 考虑天气条件和时间因素的影响

**特性**:
- 30秒生成一次电站数据
- 5分钟生成一次市场数据
- 自动数据清理（保留30天）
- 支持信号处理和优雅关闭

**启动方式**:
```bash
# 直接运行
python data_generator_daemon.py

# 使用管理脚本
./scripts/start_data_generator.sh start

# 作为系统服务
sudo systemctl start powertrading-data-generator
```

### 2. 时序数据服务 (`timeseries_service.py`)

**功能**:
- InfluxDB连接和操作封装
- 数据写入和查询接口
- 数据聚合和统计

**主要方法**:
- `write_station_data()`: 写入电站数据
- `write_vpp_data()`: 写入虚拟电厂数据
- `query_station_data()`: 查询电站历史数据
- `query_vpp_data()`: 查询虚拟电厂历史数据

### 3. 实时数据API (`realtime_data.py`)

**端点**:
- `GET /realtime/stations`: 获取电站实时数据
- `GET /realtime/vpps`: 获取虚拟电厂实时数据
- `GET /realtime/market`: 获取市场实时数据
- `GET /historical/stations/{id}`: 获取电站历史数据
- `GET /historical/vpps/{id}`: 获取虚拟电厂历史数据
- `GET /dashboard/summary`: 获取仪表盘摘要数据

## 部署指南

### 1. 环境要求

- Python 3.8+
- PostgreSQL 12+
- InfluxDB 2.0+
- Redis 6.0+

### 2. 安装依赖

```bash
pip install -r requirements.txt
```

### 3. 配置数据库

**PostgreSQL配置**:
```python
DATABASE_URL = "postgresql://user:password@host:port/database"
```

**InfluxDB配置**:
```python
INFLUXDB_URL = "http://localhost:8086"
INFLUXDB_TOKEN = "your-token"
INFLUXDB_ORG = "your-org"
INFLUXDB_BUCKET = "powertrading"
```

### 4. 初始化数据

```bash
# 创建数据库表
python init_db.py

# 创建示例数据
python init_vpp_data.py
```

### 5. 启动服务

**开发环境**:
```bash
# 启动数据生成器
python data_generator_daemon.py

# 启动API服务
uvicorn app.main:app --reload
```

**生产环境**:
```bash
# 安装系统服务
sudo ./scripts/install_service.sh

# 启动服务
sudo systemctl start powertrading-data-generator
sudo systemctl enable powertrading-data-generator
```

## 数据模型

### 电站数据 (station_data)

```json
{
  "timestamp": "2025-06-22T15:30:00Z",
  "station_id": 1,
  "active_power": 580.5,
  "reactive_power": 120.3,
  "voltage": 35.2,
  "current": 9500.0,
  "frequency": 50.0,
  "efficiency": 0.45,
  "availability": 100.0,
  "capacity_factor": 96.8,
  "generation_cost": 350.0,
  "revenue": 232.2,
  "temperature": 25.0,
  "humidity": 60.0,
  "wind_speed": 8.5,
  "solar_irradiance": 800.0
}
```

### 虚拟电厂数据 (vpp_data)

```json
{
  "timestamp": "2025-06-22T15:30:00Z",
  "vpp_id": 1,
  "total_active_power": 1250.8,
  "total_reactive_power": 280.5,
  "total_capacity": 1500.0,
  "available_capacity": 1450.0,
  "online_stations": 4,
  "total_stations": 5,
  "avg_efficiency": 0.48,
  "avg_availability": 95.2,
  "total_revenue": 500.5,
  "total_cost": 420.3,
  "net_profit": 80.2,
  "upward_regulation": 200.0,
  "downward_regulation": 800.0,
  "response_time": 120.0
}
```

## 监控和运维

### 1. 服务状态监控

```bash
# 查看服务状态
sudo systemctl status powertrading-data-generator

# 查看实时日志
sudo journalctl -u powertrading-data-generator -f

# 使用管理脚本
powertrading-data-service status
powertrading-data-service logs -f
```

### 2. 数据健康检查

```bash
# API健康检查
curl http://localhost:8000/api/realtime/health

# 数据统计
curl http://localhost:8000/api/realtime/statistics
```

### 3. 性能优化

**InfluxDB优化**:
- 设置合适的retention policy
- 配置数据压缩
- 优化查询性能

**数据生成优化**:
- 调整生成频率
- 批量写入数据
- 异步处理

## 故障排除

### 常见问题

1. **数据生成器无法启动**
   - 检查数据库连接
   - 查看日志文件
   - 验证权限设置

2. **InfluxDB连接失败**
   - 检查InfluxDB服务状态
   - 验证token和org配置
   - 确认网络连接

3. **数据查询缓慢**
   - 优化查询时间范围
   - 使用数据聚合
   - 检查索引配置

### 日志位置

- 应用日志: `/var/log/powertrading/data_generator.log`
- 系统日志: `journalctl -u powertrading-data-generator`
- API日志: FastAPI应用日志

## 扩展功能

### 1. 数据备份

```bash
# InfluxDB备份
influx backup /path/to/backup

# PostgreSQL备份
pg_dump powertrading > backup.sql
```

### 2. 集群部署

- 多个数据生成器实例
- InfluxDB集群
- 负载均衡

### 3. 实时告警

- 数据异常检测
- 服务状态监控
- 邮件/短信通知

## API使用示例

### 获取实时数据

```javascript
// 获取所有电站实时数据
const response = await fetch('/api/realtime/stations');
const data = await response.json();

// 获取特定虚拟电厂实时数据
const vppData = await fetch('/api/realtime/vpps?vpp_ids=1,2');
```

### 查询历史数据

```javascript
// 获取电站24小时历史数据
const history = await fetch('/api/historical/stations/1?hours=24&aggregation=5m');

// 获取虚拟电厂一周历史数据
const vppHistory = await fetch('/api/historical/vpps/1?hours=168&aggregation=1h');
```

这个架构提供了完整的数据服务解决方案，支持实时数据生成、存储和查询，为虚拟电厂管理系统提供了强大的数据支撑。
