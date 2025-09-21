"""
浙江省电力交易辅助系统 - NATS.io消息队列服务

实现高并发异步消息处理，替代Kafka，符合RPD.md要求
支持1000+报价/秒的高并发处理能力
"""

import asyncio
import json
import logging
from typing import Dict, Any, Optional, Callable, List
from datetime import datetime
from dataclasses import dataclass, asdict
import nats
from nats.aio.client import Client as NATS
from nats.aio.subscription import Subscription

logger = logging.getLogger(__name__)


@dataclass
class NATSMessage:
    """NATS消息数据结构"""
    subject: str
    data: Dict[str, Any]
    timestamp: datetime
    message_id: str
    source: str
    message_type: str


@dataclass
class NATSConfig:
    """NATS配置"""
    servers: List[str] = None
    user: str = None
    password: str = None
    token: str = None
    max_reconnect_attempts: int = 10
    reconnect_time_wait: int = 2
    ping_interval: int = 120
    max_outstanding_pings: int = 2
    
    def __post_init__(self):
        if self.servers is None:
            self.servers = ["nats://localhost:4222"]


class NATSService:
    """NATS.io消息队列服务"""
    
    def __init__(self, config: Optional[NATSConfig] = None):
        self.config = config or NATSConfig()
        self.nc: Optional[NATS] = None
        self.subscriptions: Dict[str, Subscription] = {}
        self.message_handlers: Dict[str, Callable] = {}
        self.is_connected = False
        self.logger = logging.getLogger(__name__)
        
        # 消息主题定义 - 符合电力交易业务
        self.subjects = {
            # 报价相关
            "bidding.submit": "trading.bidding.submit",
            "bidding.optimize": "trading.bidding.optimize", 
            "bidding.result": "trading.bidding.result",
            
            # 市场数据
            "market.price": "market.data.price",
            "market.volume": "market.data.volume",
            "market.clearing": "market.data.clearing",
            
            # 风险管理
            "risk.alert": "risk.management.alert",
            "risk.var": "risk.management.var",
            "risk.monitor": "risk.management.monitor",
            
            # 虚拟电厂
            "vpp.registration": "vpp.management.registration",
            "vpp.certification": "vpp.management.certification",
            "vpp.rating": "vpp.management.rating",
            "vpp.auxiliary": "vpp.management.auxiliary",
            
            # 系统状态
            "system.status": "system.status.update",
            "system.alert": "system.alert.notification",
            "system.health": "system.health.check",
            
            # 实时数据
            "realtime.generation": "realtime.data.generation",
            "realtime.load": "realtime.data.load",
            "realtime.price": "realtime.data.price"
        }
    
    async def connect(self) -> bool:
        """连接到NATS服务器"""
        try:
            self.nc = NATS()
            
            await self.nc.connect(
                servers=self.config.servers,
                user=self.config.user,
                password=self.config.password,
                token=self.config.token,
                max_reconnect_attempts=self.config.max_reconnect_attempts,
                reconnect_time_wait=self.config.reconnect_time_wait,
                ping_interval=self.config.ping_interval,
                max_outstanding_pings=self.config.max_outstanding_pings,
                error_cb=self._error_callback,
                disconnected_cb=self._disconnected_callback,
                reconnected_cb=self._reconnected_callback
            )
            
            self.is_connected = True
            self.logger.info(f"NATS连接成功: {self.config.servers}")
            return True
            
        except Exception as e:
            self.logger.error(f"NATS连接失败: {str(e)}")
            self.is_connected = False
            return False
    
    async def disconnect(self):
        """断开NATS连接"""
        try:
            if self.nc and self.is_connected:
                # 取消所有订阅
                for sub in self.subscriptions.values():
                    await sub.unsubscribe()
                
                await self.nc.close()
                self.is_connected = False
                self.logger.info("NATS连接已断开")
                
        except Exception as e:
            self.logger.error(f"NATS断开连接失败: {str(e)}")
    
    async def publish(
        self, 
        subject_key: str, 
        data: Dict[str, Any],
        source: str = "system",
        message_type: str = "data"
    ) -> bool:
        """发布消息"""
        try:
            if not self.is_connected or not self.nc:
                self.logger.error("NATS未连接，无法发布消息")
                return False
            
            subject = self.subjects.get(subject_key, subject_key)
            
            message = NATSMessage(
                subject=subject,
                data=data,
                timestamp=datetime.now(),
                message_id=f"{subject}_{int(datetime.now().timestamp() * 1000)}",
                source=source,
                message_type=message_type
            )
            
            message_json = json.dumps(asdict(message), default=str, ensure_ascii=False)
            
            await self.nc.publish(subject, message_json.encode('utf-8'))
            
            self.logger.debug(f"消息发布成功: {subject}")
            return True
            
        except Exception as e:
            self.logger.error(f"消息发布失败: {str(e)}")
            return False
    
    async def subscribe(
        self, 
        subject_key: str, 
        handler: Callable,
        queue_group: Optional[str] = None
    ) -> bool:
        """订阅消息"""
        try:
            if not self.is_connected or not self.nc:
                self.logger.error("NATS未连接，无法订阅消息")
                return False
            
            subject = self.subjects.get(subject_key, subject_key)
            
            async def message_handler(msg):
                try:
                    data = json.loads(msg.data.decode('utf-8'))
                    await handler(data)
                except Exception as e:
                    self.logger.error(f"消息处理失败: {str(e)}")
            
            if queue_group:
                sub = await self.nc.subscribe(subject, cb=message_handler, queue=queue_group)
            else:
                sub = await self.nc.subscribe(subject, cb=message_handler)
            
            self.subscriptions[subject] = sub
            self.message_handlers[subject] = handler
            
            self.logger.info(f"订阅成功: {subject}")
            return True
            
        except Exception as e:
            self.logger.error(f"订阅失败: {str(e)}")
            return False
    
    async def request(
        self, 
        subject_key: str, 
        data: Dict[str, Any],
        timeout: float = 5.0
    ) -> Optional[Dict[str, Any]]:
        """请求-响应模式"""
        try:
            if not self.is_connected or not self.nc:
                self.logger.error("NATS未连接，无法发送请求")
                return None
            
            subject = self.subjects.get(subject_key, subject_key)
            
            message = NATSMessage(
                subject=subject,
                data=data,
                timestamp=datetime.now(),
                message_id=f"{subject}_{int(datetime.now().timestamp() * 1000)}",
                source="request",
                message_type="request"
            )
            
            message_json = json.dumps(asdict(message), default=str, ensure_ascii=False)
            
            response = await self.nc.request(
                subject, 
                message_json.encode('utf-8'), 
                timeout=timeout
            )
            
            response_data = json.loads(response.data.decode('utf-8'))
            self.logger.debug(f"请求响应成功: {subject}")
            return response_data
            
        except Exception as e:
            self.logger.error(f"请求失败: {str(e)}")
            return None
    
    async def publish_bidding_data(self, bidding_data: Dict[str, Any]) -> bool:
        """发布报价数据 - 高频业务"""
        return await self.publish(
            "bidding.submit", 
            bidding_data, 
            source="trading_system",
            message_type="bidding"
        )
    
    async def publish_market_data(self, market_data: Dict[str, Any]) -> bool:
        """发布市场数据"""
        return await self.publish(
            "market.price", 
            market_data, 
            source="market_system",
            message_type="market_data"
        )
    
    async def publish_risk_alert(self, alert_data: Dict[str, Any]) -> bool:
        """发布风险预警"""
        return await self.publish(
            "risk.alert", 
            alert_data, 
            source="risk_system",
            message_type="alert"
        )
    
    async def publish_vpp_event(self, event_type: str, event_data: Dict[str, Any]) -> bool:
        """发布虚拟电厂事件"""
        subject_key = f"vpp.{event_type}"
        return await self.publish(
            subject_key, 
            event_data, 
            source="vpp_system",
            message_type="vpp_event"
        )
    
    async def _error_callback(self, error):
        """错误回调"""
        self.logger.error(f"NATS错误: {error}")
    
    async def _disconnected_callback(self):
        """断开连接回调"""
        self.logger.warning("NATS连接断开")
        self.is_connected = False
    
    async def _reconnected_callback(self):
        """重连回调"""
        self.logger.info("NATS重连成功")
        self.is_connected = True
    
    def get_connection_status(self) -> Dict[str, Any]:
        """获取连接状态"""
        return {
            "is_connected": self.is_connected,
            "server_info": self.nc.server_info if self.nc else None,
            "subscriptions_count": len(self.subscriptions),
            "subjects": list(self.subjects.keys())
        }


# 全局NATS服务实例
nats_service = NATSService()


async def init_nats_service(config: Optional[NATSConfig] = None) -> bool:
    """初始化NATS服务"""
    global nats_service
    if config:
        nats_service = NATSService(config)
    
    return await nats_service.connect()


async def cleanup_nats_service():
    """清理NATS服务"""
    global nats_service
    await nats_service.disconnect()
