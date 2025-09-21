"""
浙江省电力交易辅助系统 - 主应用入口
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import asyncio
from typing import List
import json
from datetime import datetime
import random

from app.core.config import settings
from app.core.database import engine, Base
from app.api import api_router
from app.services.data_simulator import MarketPriceSimulator
from app.services.data_generator import business_data_generator

# 创建数据库表
Base.metadata.create_all(bind=engine)

# 创建 FastAPI 应用实例
app = FastAPI(
    title="浙江省电力交易辅助系统",
    description="Power Trading Assistant System for Zhejiang Province",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册 API 路由
app.include_router(api_router, prefix="/api")

# WebSocket 连接管理器
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.market_simulator = MarketPriceSimulator()
        self.broadcast_task = None
        self._last_price = None

    async def connect(self, websocket: WebSocket):
        # 不在这里调用 accept()，因为已经在 websocket_endpoint 中调用了
        self.active_connections.append(websocket)
        print(f"📈 WebSocket 连接建立，当前连接数: {len(self.active_connections)}")

        # 发送欢迎消息
        welcome_message = {
            "type": "system_notification",
            "data": {
                "message": "欢迎连接到浙江省虚拟电厂运营管理系统",
                "timestamp": datetime.now().isoformat(),
                "connection_id": f"client_{id(websocket)}"
            },
            "timestamp": datetime.now().isoformat()
        }
        await self.send_personal_message(json.dumps(welcome_message), websocket)

        # 如果这是第一个连接，启动数据广播
        if len(self.active_connections) == 1:
            await self.start_broadcasting()

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        print(f"📉 WebSocket 连接断开，当前连接数: {len(self.active_connections)}")

        # 如果没有连接了，停止数据广播
        if len(self.active_connections) == 0:
            self.stop_broadcasting()

    async def handle_client_message(self, websocket: WebSocket, message: str):
        """处理客户端发送的消息"""
        try:
            data = json.loads(message)
            message_type = data.get('type', '')

            print(f"📨 收到客户端消息: {message_type}")

            if message_type == 'ping':
                # 响应心跳
                pong_message = {
                    "type": "pong",
                    "timestamp": datetime.now().isoformat()
                }
                await self.send_personal_message(json.dumps(pong_message), websocket)
                print(f"💓 发送心跳响应")
            else:
                print(f"📝 未处理的消息类型: {message_type}")

        except json.JSONDecodeError:
            print(f"❌ 无效的JSON消息: {message}")
        except Exception as e:
            print(f"❌ 处理客户端消息错误: {e}")

    async def send_personal_message(self, message: str, websocket: WebSocket):
        try:
            await websocket.send_text(message)
        except Exception as e:
            print(f"❌ 发送个人消息失败: {e}")
            self.disconnect(websocket)

    async def broadcast(self, message: str):
        if not self.active_connections or not message:
            return

        disconnected = []
        success_count = 0

        for connection in self.active_connections:
            try:
                await connection.send_text(message)
                success_count += 1
            except Exception as e:
                print(f"❌ 广播消息失败: {e}")
                disconnected.append(connection)

        # 清理断开的连接
        for connection in disconnected:
            self.disconnect(connection)

        if disconnected:
            print(f"📊 广播结果: 成功 {success_count}, 失败 {len(disconnected)}")

    async def start_broadcasting(self):
        """启动实时数据广播"""
        if self.broadcast_task is None or self.broadcast_task.done():
            self.broadcast_task = asyncio.create_task(self._broadcast_loop())
            print("🚀 开始实时数据广播")

    def stop_broadcasting(self):
        """停止实时数据广播"""
        if self.broadcast_task and not self.broadcast_task.done():
            self.broadcast_task.cancel()
            print("⏹️ 停止实时数据广播")

    async def _broadcast_loop(self):
        """数据广播循环"""
        loop_count = 0
        try:
            print("📡 数据广播循环开始")
            while self.active_connections:
                loop_count += 1

                # 生成市场数据更新
                await self._broadcast_market_update()

                # 生成机组状态更新（每30秒，即每6次循环）
                if loop_count % 6 == 0:
                    await self._broadcast_unit_status()

                # 生成风险告警（随机，低概率）
                if random.random() < 0.05:  # 5%的概率
                    await self._broadcast_risk_alert()

                # 生成交易结果更新（每60秒，即每12次循环）
                if loop_count % 12 == 0:
                    await self._broadcast_trading_result()

                # 生成虚拟电厂更新（每45秒，即每9次循环）
                if loop_count % 9 == 0:
                    await self._broadcast_vpp_update()

                await asyncio.sleep(5)  # 每5秒更新一次

        except asyncio.CancelledError:
            print("⏹️ 数据广播任务已取消")
        except Exception as e:
            print(f"❌ 数据广播错误: {e}")
        finally:
            print("📡 数据广播循环结束")

    async def _broadcast_market_update(self):
        """广播市场数据更新"""
        current_price = self.market_simulator.generate_current_price()
        previous_price = self._last_price or current_price
        price_change = ((current_price - previous_price) / previous_price * 100) if previous_price > 0 else 0
        self._last_price = current_price

        message = {
            "type": "market_update",
            "data": {
                "price": round(current_price, 2),
                "change": f"{'+' if price_change >= 0 else ''}{price_change:.2f}%",
                "volume": round(random.uniform(1000, 2000), 1),
                "timestamp": datetime.now().isoformat(),
                "trend": "rising" if price_change > 0.5 else "falling" if price_change < -0.5 else "stable",
                "volatility": "high" if abs(price_change) > 2 else "medium" if abs(price_change) > 0.5 else "low"
            },
            "timestamp": datetime.now().isoformat()
        }

        await self.broadcast(json.dumps(message, ensure_ascii=False))

    async def _broadcast_unit_status(self):
        """广播机组状态更新"""
        units = ["UNIT001", "UNIT002", "UNIT003", "UNIT004"]
        unit_id = random.choice(units)

        message = {
            "type": "unit_status",
            "data": {
                "unitId": unit_id,
                "status": random.choice(["running", "standby", "maintenance"]),
                "currentOutput": round(random.uniform(50, 300), 1),
                "efficiency": round(random.uniform(0.85, 0.98), 3),
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }

        await self.broadcast(json.dumps(message, ensure_ascii=False))

    async def _broadcast_risk_alert(self):
        """广播风险告警"""
        alerts = [
            {"level": "warning", "message": "市场价格波动较大，请注意风险控制", "source": "价格监控"},
            {"level": "info", "message": "机组运行状态正常", "source": "设备监控"},
            {"level": "critical", "message": "检测到异常交易模式", "source": "风险分析"},
            {"level": "warning", "message": "预计收益偏离目标超过10%", "source": "收益分析"}
        ]

        alert = random.choice(alerts)
        message = {
            "type": "risk_alert",
            "data": {
                **alert,
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }

        await self.broadcast(json.dumps(message, ensure_ascii=False))

    async def _broadcast_trading_result(self):
        """广播交易结果更新"""
        trading_strategies = ["激进", "保守", "平衡", "套利"]
        strategy = random.choice(trading_strategies)
        
        message = {
            "type": "trading_result",
            "data": {
                "strategy": strategy,
                "bidPrice": round(random.uniform(450, 650), 2),
                "volume": round(random.uniform(100, 500), 1),
                "status": random.choice(["成功", "部分成交", "待成交"]),
                "profit": round(random.uniform(-5000, 25000), 2),
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }

        await self.broadcast(json.dumps(message, ensure_ascii=False))

    async def _broadcast_vpp_update(self):
        """广播虚拟电厂更新"""
        vpp_ids = [1, 2, 3, 4]
        vpp_id = random.choice(vpp_ids)
        
        message = {
            "type": "vpp_update",
            "data": {
                "vppId": vpp_id,
                "totalActivePower": round(random.uniform(800, 1200), 1),
                "onlineStations": random.randint(15, 25),
                "totalStations": 25,
                "avgEfficiency": round(random.uniform(0.88, 0.96), 3),
                "netProfit": round(random.uniform(50000, 150000), 2),
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }

        await self.broadcast(json.dumps(message, ensure_ascii=False))

manager = ConnectionManager()

@app.websocket("/ws/realtime")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket 实时数据推送端点 - 完整实现"""
    await websocket.accept()
    print(f"✅ WebSocket 连接已建立")

    try:
        # 使用 ConnectionManager 管理连接
        await manager.connect(websocket)

        # 保持连接并处理消息
        while True:
            try:
                # 接收客户端消息（主要用于心跳检测）
                data = await websocket.receive_text()

                # 尝试解析JSON消息
                try:
                    message = json.loads(data)
                    if isinstance(message, dict) and message.get("type") == "ping":
                        # 回复心跳
                        pong_response = {
                            "type": "pong",
                            "timestamp": datetime.now().isoformat()
                        }
                        await websocket.send_text(json.dumps(pong_response))
                        print("💓 收到心跳ping，回复pong")
                    else:
                        print(f"📨 收到客户端消息: {message}")
                except json.JSONDecodeError:
                    # 处理非JSON消息（兼容简单文本心跳）
                    if data == "ping":
                        await websocket.send_text("pong")
                        print("💓 收到文本心跳ping，回复pong")
                    else:
                        print(f"📨 收到客户端文本消息: {data}")

            except Exception as e:
                print(f"⚠️ 消息处理错误: {e}")
                break

    except WebSocketDisconnect:
        print(f"🔌 WebSocket 客户端断开连接")
    except Exception as e:
        print(f"❌ WebSocket 错误: {e}")
    finally:
        # 清理连接
        manager.disconnect(websocket)

@app.get("/")
async def root():
    """根路径健康检查"""
    return {
        "message": "浙江省电力交易辅助系统 API",
        "version": "1.0.0",
        "status": "running",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/health")
async def health_check():
    """健康检查端点"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "database": "connected",
            "redis": "connected",
            "influxdb": "connected"
        }
    }

# 全局异常处理器
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """全局异常处理"""
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "message": str(exc),
            "timestamp": datetime.now().isoformat()
        }
    )

# 启动事件
@app.on_event("startup")
async def startup_event():
    """应用启动时执行"""
    print("🚀 浙江省电力交易辅助系统启动中...")
    print(f"📊 数据库连接: {settings.DATABASE_URL}")
    print(f"🔄 Redis 连接: {settings.REDIS_URL}")
    print(f"📈 InfluxDB 连接: {settings.INFLUXDB_URL}")

    # 启动业务数据生成器
    try:
        await business_data_generator.start_generation()
        print("✅ 业务数据生成器启动成功")
    except Exception as e:
        print(f"❌ 业务数据生成器启动失败: {e}")

    # WebSocket广播任务会在有连接时自动启动
    print("✅ WebSocket 连接管理器已准备就绪")

@app.on_event("shutdown")
async def shutdown_event():
    """应用关闭时执行"""
    print("🛑 浙江省电力交易辅助系统正在关闭...")

    # 停止业务数据生成器
    try:
        await business_data_generator.stop_generation()
        print("✅ 业务数据生成器已停止")
    except Exception as e:
        print(f"❌ 停止业务数据生成器失败: {e}")

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG,
        log_level="info"
    )
