"""
实时业务数据生成器 - 生成电站、虚拟电厂等业务数据
"""

import asyncio
import random
import logging
from datetime import datetime, timedelta
from typing import Dict, Any
from app.services.timeseries_service import timeseries_service

logger = logging.getLogger(__name__)


class BusinessDataGenerator:
    """业务数据生成器"""
    
    def __init__(self):
        self.is_running = False
        self.generation_task = None
        
        # 电站配置
        self.station_count = 15
        self.vpp_count = 5
        
        # 数据生成间隔（秒）
        self.generation_interval = 30
    
    async def start_generation(self):
        """开始数据生成"""
        if self.is_running:
            logger.warning("数据生成器已在运行")
            return
        
        self.is_running = True
        self.generation_task = asyncio.create_task(self._generation_loop())
        logger.info("🚀 业务数据生成器已启动")
    
    async def stop_generation(self):
        """停止数据生成"""
        if not self.is_running:
            return
        
        self.is_running = False
        if self.generation_task:
            self.generation_task.cancel()
            try:
                await self.generation_task
            except asyncio.CancelledError:
                pass
        
        logger.info("🛑 业务数据生成器已停止")
    
    async def _generation_loop(self):
        """数据生成循环"""
        try:
            while self.is_running:
                # 生成电站数据
                await self._generate_station_data()
                
                # 生成虚拟电厂数据
                await self._generate_vpp_data()
                
                # 生成市场数据
                await self._generate_market_data()
                
                # 等待下次生成
                await asyncio.sleep(self.generation_interval)
                
        except asyncio.CancelledError:
            logger.info("数据生成循环被取消")
        except Exception as e:
            logger.error(f"数据生成循环出错: {e}")
    
    async def _generate_station_data(self):
        """生成电站数据"""
        try:
            current_time = datetime.now()
            
            for station_id in range(1, self.station_count + 1):
                # 模拟电站运行状态
                is_online = random.random() > 0.1  # 90%在线率
                
                if is_online:
                    base_power = random.uniform(15, 45)  # 基础功率
                    efficiency = random.uniform(0.85, 0.95)
                    availability = random.uniform(0.9, 1.0)
                else:
                    base_power = 0
                    efficiency = 0
                    availability = 0
                
                station_data = {
                    "active_power": round(base_power, 2),
                    "reactive_power": round(base_power * 0.3, 2),
                    "voltage": round(random.uniform(220, 240), 1),
                    "current": round(base_power * 4.5, 1) if base_power > 0 else 0,
                    "frequency": round(random.uniform(49.9, 50.1), 2),
                    "efficiency": round(efficiency, 3),
                    "availability": round(availability, 3),
                    "temperature": round(random.uniform(25, 45), 1),
                    "humidity": round(random.uniform(40, 70), 1),
                    "wind_speed": round(random.uniform(0, 15), 1),
                    "solar_irradiance": round(random.uniform(0, 1000), 1)
                }
                
                # 写入时序数据库
                timeseries_service.write_station_data(station_id, station_data, current_time)
            
            logger.debug(f"✅ 生成了 {self.station_count} 个电站的数据")
            
        except Exception as e:
            logger.error(f"❌ 生成电站数据失败: {e}")
    
    async def _generate_vpp_data(self):
        """生成虚拟电厂数据"""
        try:
            current_time = datetime.now()
            
            for vpp_id in range(1, self.vpp_count + 1):
                # 计算虚拟电厂聚合数据
                stations_per_vpp = self.station_count // self.vpp_count
                online_stations = random.randint(int(stations_per_vpp * 0.8), stations_per_vpp)
                
                total_active_power = random.uniform(100, 300)
                total_reactive_power = total_active_power * 0.3
                avg_efficiency = random.uniform(0.85, 0.95)
                total_capacity = random.uniform(200, 400)
                
                vpp_data = {
                    "total_active_power": round(total_active_power, 2),
                    "total_reactive_power": round(total_reactive_power, 2),
                    "station_count": stations_per_vpp,
                    "online_stations": online_stations,
                    "avg_efficiency": round(avg_efficiency, 3),
                    "total_capacity": round(total_capacity, 2),
                    "net_profit": round(random.uniform(20000, 80000), 2),
                    "upward_regulation": round(random.uniform(0, 30), 2),
                    "downward_regulation": round(random.uniform(0, 30), 2),
                    "response_time": round(random.uniform(1, 5), 2)
                }
                
                # 写入时序数据库
                timeseries_service.write_vpp_data(vpp_id, vpp_data, current_time)
            
            logger.debug(f"✅ 生成了 {self.vpp_count} 个虚拟电厂的数据")
            
        except Exception as e:
            logger.error(f"❌ 生成虚拟电厂数据失败: {e}")
    
    async def _generate_market_data(self):
        """生成市场数据"""
        try:
            current_time = datetime.now()
            
            # 模拟市场价格波动
            base_price = 450  # 基础电价
            price_variation = random.uniform(-50, 50)
            electricity_price = base_price + price_variation
            
            market_data = {
                "electricity_price": round(electricity_price, 2),
                "demand": round(random.uniform(1500, 2500), 2),
                "supply": round(random.uniform(1600, 2600), 2),
                "frequency_regulation_price": round(random.uniform(80, 150), 2),
                "spinning_reserve_price": round(random.uniform(50, 120), 2),
                "peak_shaving_price": round(random.uniform(60, 140), 2),
                "period_type": random.choice(["peak", "normal", "valley"]),
                "market_status": "open"
            }
            
            # 写入时序数据库
            timeseries_service.write_market_data(market_data, current_time)
            
            logger.debug("✅ 生成了市场数据")
            
        except Exception as e:
            logger.error(f"❌ 生成市场数据失败: {e}")
    
    async def generate_historical_data(self, days: int = 7):
        """生成历史数据"""
        try:
            logger.info(f"🔄 开始生成 {days} 天的历史数据...")
            
            end_time = datetime.now()
            start_time = end_time - timedelta(days=days)
            
            # 每5分钟生成一次数据
            interval_minutes = 5
            total_intervals = int((end_time - start_time).total_seconds() / (interval_minutes * 60))
            
            for i in range(total_intervals):
                timestamp = start_time + timedelta(minutes=i * interval_minutes)
                
                # 生成电站历史数据
                for station_id in range(1, self.station_count + 1):
                    station_data = self._generate_historical_station_data()
                    timeseries_service.write_station_data(station_id, station_data, timestamp)
                
                # 生成虚拟电厂历史数据
                for vpp_id in range(1, self.vpp_count + 1):
                    vpp_data = self._generate_historical_vpp_data()
                    timeseries_service.write_vpp_data(vpp_id, vpp_data, timestamp)
                
                # 生成市场历史数据
                market_data = self._generate_historical_market_data()
                timeseries_service.write_market_data(market_data, timestamp)
                
                # 每100个间隔打印一次进度
                if i % 100 == 0:
                    progress = (i / total_intervals) * 100
                    logger.info(f"📊 历史数据生成进度: {progress:.1f}%")
            
            logger.info(f"✅ 成功生成 {days} 天的历史数据")
            
        except Exception as e:
            logger.error(f"❌ 生成历史数据失败: {e}")
    
    def _generate_historical_station_data(self) -> Dict[str, Any]:
        """生成历史电站数据"""
        is_online = random.random() > 0.15  # 85%在线率
        
        if is_online:
            base_power = random.uniform(10, 50)
            efficiency = random.uniform(0.80, 0.95)
            availability = random.uniform(0.85, 1.0)
        else:
            base_power = 0
            efficiency = 0
            availability = 0
        
        return {
            "active_power": round(base_power, 2),
            "reactive_power": round(base_power * 0.3, 2),
            "voltage": round(random.uniform(215, 245), 1),
            "current": round(base_power * 4.5, 1) if base_power > 0 else 0,
            "frequency": round(random.uniform(49.8, 50.2), 2),
            "efficiency": round(efficiency, 3),
            "availability": round(availability, 3),
            "temperature": round(random.uniform(20, 50), 1),
            "humidity": round(random.uniform(30, 80), 1),
            "wind_speed": round(random.uniform(0, 20), 1),
            "solar_irradiance": round(random.uniform(0, 1200), 1)
        }
    
    def _generate_historical_vpp_data(self) -> Dict[str, Any]:
        """生成历史虚拟电厂数据"""
        stations_per_vpp = self.station_count // self.vpp_count
        online_stations = random.randint(int(stations_per_vpp * 0.7), stations_per_vpp)
        
        total_active_power = random.uniform(80, 350)
        total_reactive_power = total_active_power * 0.3
        avg_efficiency = random.uniform(0.80, 0.95)
        total_capacity = random.uniform(180, 450)
        
        return {
            "total_active_power": round(total_active_power, 2),
            "total_reactive_power": round(total_reactive_power, 2),
            "station_count": stations_per_vpp,
            "online_stations": online_stations,
            "avg_efficiency": round(avg_efficiency, 3),
            "total_capacity": round(total_capacity, 2),
            "net_profit": round(random.uniform(15000, 90000), 2),
            "upward_regulation": round(random.uniform(0, 40), 2),
            "downward_regulation": round(random.uniform(0, 40), 2),
            "response_time": round(random.uniform(0.5, 6), 2)
        }
    
    def _generate_historical_market_data(self) -> Dict[str, Any]:
        """生成历史市场数据"""
        base_price = 450
        price_variation = random.uniform(-80, 80)
        electricity_price = base_price + price_variation
        
        return {
            "electricity_price": round(electricity_price, 2),
            "demand": round(random.uniform(1200, 2800), 2),
            "supply": round(random.uniform(1300, 2900), 2),
            "frequency_regulation_price": round(random.uniform(60, 180), 2),
            "spinning_reserve_price": round(random.uniform(40, 140), 2),
            "peak_shaving_price": round(random.uniform(50, 160), 2),
            "period_type": random.choice(["peak", "normal", "valley"]),
            "market_status": random.choice(["open", "closed"])
        }


# 创建全局数据生成器实例
business_data_generator = BusinessDataGenerator()
