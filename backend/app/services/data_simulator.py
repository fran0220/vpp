"""
浙江省电力交易辅助系统 - 数据模拟器服务
"""

import math
import random
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from abc import ABC, abstractmethod
import json

from app.core.config import settings
from app.core.database import redis_client, influxdb_manager

class DataSourceInterface(ABC):
    """数据源接口"""
    
    @abstractmethod
    def get_market_price(self) -> float:
        pass
    
    @abstractmethod
    def get_unit_status(self, unit_id: str) -> dict:
        pass
    
    @abstractmethod
    def get_trading_results(self, date: str) -> list:
        pass

class MarketPriceSimulator:
    """市场价格模拟器"""
    
    def __init__(self):
        self.base_price = 500.0  # 基础电价
        self.volatility = 0.1    # 波动率
        self.trend_factor = 0.0  # 趋势因子
        self.scenario = "normal" # 市场场景
        
    def set_scenario(self, scenario: str):
        """设置市场场景"""
        self.scenario = scenario
        
        if scenario == "volatile":
            self.volatility = 0.25
            self.trend_factor = random.uniform(-0.1, 0.1)
        elif scenario == "crisis":
            self.volatility = 0.4
            self.trend_factor = random.uniform(-0.2, 0.2)
        elif scenario == "recovery":
            self.volatility = 0.15
            self.trend_factor = 0.05
        else:  # normal
            self.volatility = 0.1
            self.trend_factor = 0.0
    
    def generate_current_price(self) -> float:
        """生成当前电价"""
        current_time = datetime.now()
        hour = current_time.hour
        minute = current_time.minute
        
        # 基于时间的峰谷电价模拟
        time_factor = (hour + minute / 60.0 - 6) * math.pi / 12
        seasonal_price = self.base_price + 200 * math.sin(time_factor)
        
        # 添加随机波动
        random_factor = random.gauss(0, self.volatility)
        price_with_volatility = seasonal_price * (1 + random_factor)
        
        # 添加趋势
        trend_adjustment = seasonal_price * self.trend_factor
        final_price = price_with_volatility + trend_adjustment
        
        # 确保价格在合理范围内
        final_price = max(200, min(1000, final_price))
        
        return round(final_price, 2)
    
    def generate_price_forecast(self, hours: int = 24) -> List[Dict]:
        """生成价格预测数据"""
        forecast = []
        current_time = datetime.now()
        
        for i in range(hours):
            future_time = current_time + timedelta(hours=i)
            hour = future_time.hour
            
            # 基础价格模式
            time_factor = (hour - 6) * math.pi / 12
            base_forecast = self.base_price + 200 * math.sin(time_factor)
            
            # 添加预测不确定性
            uncertainty = random.gauss(0, self.volatility * 0.5)
            forecast_price = base_forecast * (1 + uncertainty)
            forecast_price = max(200, min(1000, forecast_price))
            
            forecast.append({
                "timestamp": future_time.isoformat(),
                "price": round(forecast_price, 2),
                "confidence": round(random.uniform(0.7, 0.95), 2),
                "range": {
                    "min": round(forecast_price * 0.9, 2),
                    "max": round(forecast_price * 1.1, 2)
                }
            })
        
        return forecast

class UnitStatusSimulator:
    """机组状态模拟器"""
    
    def __init__(self):
        self.units = {}
        self._initialize_units()
    
    def _initialize_units(self):
        """初始化机组状态"""
        unit_types = ["thermal", "hydro", "wind", "solar"]
        statuses = ["running", "standby", "maintenance"]
        
        for i in range(1, 11):
            unit_id = f"UNIT-{i:03d}"
            unit_type = random.choice(unit_types)
            
            # 根据机组类型设置容量
            capacity_ranges = {
                "thermal": (300, 1000),
                "hydro": (100, 500),
                "wind": (50, 200),
                "solar": (20, 100)
            }
            
            capacity = round(random.uniform(*capacity_ranges[unit_type]), 1)
            status = random.choice(statuses)
            
            self.units[unit_id] = {
                "unitId": unit_id,
                "type": unit_type,
                "capacity": capacity,
                "status": status,
                "currentOutput": 0 if status == "maintenance" else round(capacity * random.uniform(0.6, 0.9), 1),
                "efficiency": round(random.uniform(0.85, 0.95), 3),
                "temperature": round(random.uniform(60, 90), 1) if unit_type == "thermal" else None,
                "lastUpdate": datetime.now().isoformat()
            }
    
    def update_unit_status(self, unit_id: str) -> Dict:
        """更新机组状态"""
        if unit_id not in self.units:
            return None
        
        unit = self.units[unit_id]
        
        # 随机状态变化（小概率）
        if random.random() < 0.05:  # 5% 概率状态变化
            statuses = ["running", "standby", "maintenance"]
            current_status = unit["status"]
            new_status = random.choice([s for s in statuses if s != current_status])
            unit["status"] = new_status
        
        # 更新出力
        if unit["status"] == "maintenance":
            unit["currentOutput"] = 0
        elif unit["status"] == "standby":
            unit["currentOutput"] = round(unit["capacity"] * random.uniform(0.1, 0.3), 1)
        else:  # running
            # 出力在额定容量的60%-95%之间波动
            current_output = unit["currentOutput"]
            max_change = unit["capacity"] * 0.05  # 最大变化5%
            change = random.uniform(-max_change, max_change)
            new_output = current_output + change
            new_output = max(0, min(unit["capacity"], new_output))
            unit["currentOutput"] = round(new_output, 1)
        
        # 更新效率
        if unit["status"] == "running":
            efficiency_change = random.uniform(-0.01, 0.01)
            new_efficiency = unit["efficiency"] + efficiency_change
            unit["efficiency"] = round(max(0.7, min(0.98, new_efficiency)), 3)
        
        # 更新温度（仅火电机组）
        if unit["type"] == "thermal" and unit["status"] == "running":
            temp_change = random.uniform(-2, 2)
            new_temp = unit["temperature"] + temp_change
            unit["temperature"] = round(max(50, min(100, new_temp)), 1)
        
        unit["lastUpdate"] = datetime.now().isoformat()
        return unit.copy()
    
    def get_all_units_status(self) -> List[Dict]:
        """获取所有机组状态"""
        return [self.update_unit_status(unit_id) for unit_id in self.units.keys()]

class TradingResultSimulator:
    """交易结果模拟器"""
    
    def __init__(self):
        self.market_price_simulator = MarketPriceSimulator()
    
    def simulate_clearing_result(self, bid_data: Dict) -> Dict:
        """模拟出清结果"""
        current_price = self.market_price_simulator.generate_current_price()
        
        # 计算中标情况
        cleared_bids = []
        total_cleared_quantity = 0
        total_revenue = 0
        
        for bid in bid_data.get("bids", []):
            bid_price = bid["price"]
            bid_quantity = bid["quantity"]
            
            # 简化的中标逻辑：价格低于市场价格则中标
            if bid_price <= current_price:
                clearing_price = min(bid_price, current_price)
                cleared_quantity = bid_quantity
                revenue = cleared_quantity * clearing_price
                
                cleared_bids.append({
                    "originalBid": bid,
                    "clearedQuantity": cleared_quantity,
                    "clearingPrice": clearing_price,
                    "revenue": round(revenue, 2)
                })
                
                total_cleared_quantity += cleared_quantity
                total_revenue += revenue
        
        # 计算偏差和惩罚
        expected_output = sum(bid["quantity"] for bid in bid_data.get("bids", []))
        deviation = total_cleared_quantity - expected_output
        deviation_penalty = abs(deviation) * current_price * 0.1 if abs(deviation) > expected_output * 0.05 else 0
        
        return {
            "clearingId": f"clearing-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "marketPrice": current_price,
            "totalClearedQuantity": round(total_cleared_quantity, 1),
            "totalRevenue": round(total_revenue, 2),
            "clearedBids": cleared_bids,
            "deviation": round(deviation, 1),
            "deviationPenalty": round(deviation_penalty, 2),
            "netRevenue": round(total_revenue - deviation_penalty, 2),
            "clearingTime": datetime.now().isoformat(),
            "status": "completed"
        }

class MockDataAdapter(DataSourceInterface):
    """模拟数据适配器"""
    
    def __init__(self):
        self.price_simulator = MarketPriceSimulator()
        self.unit_simulator = UnitStatusSimulator()
        self.trading_simulator = TradingResultSimulator()
    
    def get_market_price(self) -> float:
        return self.price_simulator.generate_current_price()
    
    def get_unit_status(self, unit_id: str) -> dict:
        return self.unit_simulator.update_unit_status(unit_id)
    
    def get_trading_results(self, date: str) -> list:
        # 生成模拟交易结果
        results = []
        for i in range(random.randint(5, 15)):
            result = {
                "tradingId": f"trade-{date}-{i:03d}",
                "unitId": f"UNIT-{random.randint(1, 10):03d}",
                "quantity": round(random.uniform(100, 500), 1),
                "price": round(random.uniform(450, 600), 2),
                "revenue": round(random.uniform(50000, 300000), 2),
                "timestamp": f"{date}T{random.randint(0, 23):02d}:{random.randint(0, 59):02d}:00Z"
            }
            results.append(result)
        return results

class DataSourceFactory:
    """数据源工厂"""
    
    @staticmethod
    def create_data_source(source_type: str = None) -> DataSourceInterface:
        if not source_type:
            source_type = settings.DATA_SOURCE_TYPE
        
        if source_type == "mock":
            return MockDataAdapter()
        elif source_type == "real":
            # 这里可以实现真实数据适配器
            raise NotImplementedError("真实数据适配器尚未实现")
        else:
            raise ValueError(f"未知的数据源类型: {source_type}")

# 全局数据模拟器实例
market_simulator = MarketPriceSimulator()
unit_simulator = UnitStatusSimulator()
trading_simulator = TradingResultSimulator()
data_adapter = MockDataAdapter()

class RealtimeDataBroadcaster:
    """实时数据广播器"""
    
    def __init__(self):
        self.is_running = False
        self.subscribers = []
    
    async def start_broadcasting(self):
        """开始广播实时数据"""
        self.is_running = True
        
        while self.is_running:
            try:
                # 生成实时数据
                market_data = {
                    "type": "market_update",
                    "data": {
                        "price": market_simulator.generate_current_price(),
                        "timestamp": datetime.now().isoformat(),
                        "trend": random.choice(["rising", "falling", "stable"]),
                        "volume": round(random.uniform(1000, 2000), 1)
                    }
                }
                
                # 广播数据（这里需要与 WebSocket 管理器集成）
                await self._broadcast_data(market_data)
                
                # 等待下一次更新
                await asyncio.sleep(settings.SIMULATION_UPDATE_INTERVAL)
                
            except Exception as e:
                print(f"数据广播错误: {e}")
                await asyncio.sleep(1)
    
    async def _broadcast_data(self, data: Dict):
        """广播数据到所有订阅者"""
        # 这里需要与 WebSocket 连接管理器集成
        # 暂时只打印日志
        print(f"广播数据: {data['type']} - {data['data']['price']}")
    
    def stop_broadcasting(self):
        """停止广播"""
        self.is_running = False

# 全局广播器实例
broadcaster = RealtimeDataBroadcaster()
