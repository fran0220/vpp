#!/usr/bin/env python3
"""
虚拟电厂数据生成守护进程
独立运行的后台服务，持续生成实时数据并写入时序数据库
"""

import sys
import os
import time
import signal
import logging
import asyncio
from datetime import datetime, timedelta
from pathlib import Path
import random
import math
import pytz
from typing import Dict, List, Optional

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from app.core.database import SessionLocal
from app.models.virtual_power_plant import (
    VirtualPowerPlant, PowerStation, VirtualPowerPlantStation,
    PowerStationType, PowerStationStatus, VirtualPowerPlantStatus
)
from app.services.timeseries_service import timeseries_service

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/powertrading/data_generator.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)


class DataGeneratorDaemon:
    """数据生成守护进程"""

    def __init__(self):
        self.db = SessionLocal()
        self.running = False
        self.update_interval = 30  # 30秒生成一次数据
        self.market_update_interval = 900  # 15分钟更新一次市场数据（符合浙江交易中心要求）
        self.trading_update_interval = 300  # 5分钟更新一次交易数据
        self.risk_update_interval = 60  # 1分钟更新一次风险数据

        # 设置上海时区
        self.timezone = pytz.timezone('Asia/Shanghai')
        self.last_market_update = datetime.now(self.timezone)
        self.last_trading_update = datetime.now(self.timezone)
        self.last_risk_update = datetime.now(self.timezone)
        
        # 电站特性参数
        self.station_characteristics = {
            PowerStationType.THERMAL: {
                "base_efficiency": 0.45,
                "efficiency_variance": 0.05,
                "output_stability": 0.95,
                "response_time": 300,
                "min_output_ratio": 0.3,
                "cost_per_mwh": 350
            },
            PowerStationType.HYDRO: {
                "base_efficiency": 0.90,
                "efficiency_variance": 0.02,
                "output_stability": 0.85,
                "response_time": 60,
                "min_output_ratio": 0.1,
                "cost_per_mwh": 150
            },
            PowerStationType.WIND: {
                "base_efficiency": 0.35,
                "efficiency_variance": 0.15,
                "output_stability": 0.60,
                "response_time": 30,
                "min_output_ratio": 0.0,
                "cost_per_mwh": 80
            },
            PowerStationType.SOLAR: {
                "base_efficiency": 0.20,
                "efficiency_variance": 0.10,
                "output_stability": 0.70,
                "response_time": 10,
                "min_output_ratio": 0.0,
                "cost_per_mwh": 100
            },
            PowerStationType.NUCLEAR: {
                "base_efficiency": 0.33,
                "efficiency_variance": 0.01,
                "output_stability": 0.98,
                "response_time": 3600,
                "min_output_ratio": 0.7,
                "cost_per_mwh": 200
            },
            PowerStationType.STORAGE: {
                "base_efficiency": 0.85,
                "efficiency_variance": 0.05,
                "output_stability": 0.95,
                "response_time": 5,
                "min_output_ratio": -1.0,
                "cost_per_mwh": 120
            }
        }
        
        # 注册信号处理
        signal.signal(signal.SIGTERM, self._signal_handler)
        signal.signal(signal.SIGINT, self._signal_handler)
    
    def _signal_handler(self, signum, frame):
        """信号处理器"""
        logger.info(f"收到信号 {signum}，准备停止服务...")
        self.stop()
    
    def simulate_weather_conditions(self) -> dict:
        """模拟天气条件"""
        current_time = datetime.now()
        hour = current_time.hour
        
        # 模拟日照强度（影响光伏）
        if 6 <= hour <= 18:
            base_solar = math.sin((hour - 6) * math.pi / 12) * 800
            solar_irradiance = max(0, base_solar + random.gauss(0, 100))
        else:
            solar_irradiance = 0
        
        # 模拟风速（影响风电）
        base_wind = 8 + 3 * math.sin(hour * math.pi / 12)
        wind_speed = max(0, base_wind + random.gauss(0, 2))
        
        # 模拟温度
        base_temp = 20 + 10 * math.sin((hour - 6) * math.pi / 12)
        temperature = base_temp + random.gauss(0, 3)
        
        # 模拟湿度
        humidity = 60 + random.gauss(0, 15)
        humidity = max(20, min(95, humidity))
        
        return {
            "solar_irradiance": solar_irradiance,
            "wind_speed": wind_speed,
            "temperature": temperature,
            "humidity": humidity
        }
    
    def calculate_station_output(self, station: PowerStation, weather: dict) -> dict:
        """计算电站出力"""
        characteristics = self.station_characteristics.get(
            station.station_type, 
            self.station_characteristics[PowerStationType.THERMAL]
        )
        
        # 基础出力计算
        if station.station_type == PowerStationType.SOLAR:
            capacity_factor = weather["solar_irradiance"] / 1000
            capacity_factor = min(1.0, capacity_factor)
        elif station.station_type == PowerStationType.WIND:
            wind_speed = weather["wind_speed"]
            if wind_speed < 3:
                capacity_factor = 0
            elif wind_speed > 25:
                capacity_factor = 0
            elif wind_speed > 12:
                capacity_factor = 1.0
            else:
                capacity_factor = (wind_speed - 3) / 9
        else:
            base_factor = characteristics["output_stability"]
            capacity_factor = base_factor + random.gauss(0, 1 - base_factor) * 0.1
            capacity_factor = max(characteristics["min_output_ratio"], min(1.0, capacity_factor))
        
        # 考虑电站状态
        if station.status != PowerStationStatus.ONLINE:
            capacity_factor = 0
        
        # 计算实际出力
        active_power = station.installed_capacity * capacity_factor
        
        # 计算效率
        base_efficiency = characteristics["base_efficiency"]
        efficiency_variance = characteristics["efficiency_variance"]
        efficiency = base_efficiency + random.gauss(0, efficiency_variance)
        efficiency = max(0.1, min(1.0, efficiency))
        
        # 计算其他参数
        reactive_power = active_power * random.uniform(0.1, 0.3)
        voltage = 35 + random.gauss(0, 1)
        current = active_power * 1000 / (voltage * math.sqrt(3)) if voltage > 0 else 0
        frequency = 50.0 + random.gauss(0, 0.1)
        
        # 计算成本和收益
        generation_cost = characteristics["cost_per_mwh"] * (1 + random.gauss(0, 0.1))
        market_price = 400 + random.gauss(0, 50)
        revenue = active_power * market_price / 1000
        
        return {
            "active_power": active_power,
            "reactive_power": reactive_power,
            "voltage": voltage,
            "current": current,
            "frequency": frequency,
            "efficiency": efficiency,
            "availability": 100.0 if station.status == PowerStationStatus.ONLINE else 0.0,
            "capacity_factor": capacity_factor * 100,
            "generation_cost": generation_cost,
            "revenue": revenue,
            "temperature": weather["temperature"],
            "humidity": weather["humidity"],
            "wind_speed": weather["wind_speed"],
            "solar_irradiance": weather["solar_irradiance"]
        }
    
    def generate_station_data(self):
        """生成电站数据"""
        try:
            # 获取所有电站
            stations = self.db.query(PowerStation).all()
            
            if not stations:
                logger.warning("没有找到电站数据")
                return
            
            # 模拟天气条件
            weather = self.simulate_weather_conditions()
            current_time = datetime.now()
            
            logger.info(f"开始生成 {len(stations)} 个电站的数据")
            
            for station in stations:
                # 计算电站出力
                output_data = self.calculate_station_output(station, weather)
                
                # 写入时序数据库
                timeseries_service.write_station_data(
                    station_id=station.id,
                    data=output_data,
                    timestamp=current_time
                )
                
                # 更新PostgreSQL中的当前状态
                station.current_output = output_data["active_power"]
                station.efficiency = output_data["efficiency"]
                station.availability = output_data["availability"]
            
            self.db.commit()
            logger.info(f"✅ 电站数据生成完成: {len(stations)} 个电站")
            
        except Exception as e:
            logger.error(f"❌ 生成电站数据失败: {e}")
            self.db.rollback()
    
    def generate_vpp_data(self):
        """生成虚拟电厂聚合数据"""
        try:
            # 获取所有活跃的虚拟电厂
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()
            
            if not vpps:
                logger.warning("没有找到活跃的虚拟电厂")
                return
            
            current_time = datetime.now()
            logger.info(f"开始生成 {len(vpps)} 个虚拟电厂的聚合数据")
            
            for vpp in vpps:
                # 获取虚拟电厂的电站
                associations = self.db.query(VirtualPowerPlantStation, PowerStation).join(
                    PowerStation, VirtualPowerPlantStation.station_id == PowerStation.id
                ).filter(
                    VirtualPowerPlantStation.vpp_id == vpp.id,
                    VirtualPowerPlantStation.is_active == True
                ).all()
                
                if not associations:
                    continue
                
                # 计算聚合数据
                total_active_power = 0
                total_reactive_power = 0
                total_capacity = 0
                available_capacity = 0
                online_stations = 0
                total_stations = len(associations)
                total_efficiency = 0
                total_availability = 0
                total_revenue = 0
                total_cost = 0
                upward_regulation = 0
                downward_regulation = 0
                
                for association, station in associations:
                    total_capacity += station.installed_capacity
                    
                    if station.status == PowerStationStatus.ONLINE:
                        online_stations += 1
                        available_capacity += station.installed_capacity
                        
                        current_output = station.current_output or 0
                        total_active_power += current_output * association.weight
                        total_reactive_power += current_output * 0.2 * association.weight
                        
                        upward_regulation += max(0, station.installed_capacity - current_output)
                        downward_regulation += max(0, current_output - (station.min_output or 0))
                        
                        total_efficiency += station.efficiency or 0
                        total_availability += station.availability or 0
                        
                        # 简化的收益和成本计算
                        characteristics = self.station_characteristics.get(station.station_type)
                        if characteristics:
                            cost = characteristics["cost_per_mwh"] * current_output / 1000
                            revenue = 400 * current_output / 1000  # 假设市场价格400元/MWh
                            total_cost += cost * association.weight
                            total_revenue += revenue * association.weight
                
                # 计算平均值
                avg_efficiency = total_efficiency / total_stations if total_stations > 0 else 0
                avg_availability = total_availability / total_stations if total_stations > 0 else 0
                net_profit = total_revenue - total_cost
                
                # 构建聚合数据
                vpp_data = {
                    "total_active_power": total_active_power,
                    "total_reactive_power": total_reactive_power,
                    "total_capacity": total_capacity,
                    "available_capacity": available_capacity,
                    "online_stations": online_stations,
                    "total_stations": total_stations,
                    "avg_efficiency": avg_efficiency,
                    "avg_availability": avg_availability,
                    "total_revenue": total_revenue,
                    "total_cost": total_cost,
                    "net_profit": net_profit,
                    "upward_regulation": upward_regulation,
                    "downward_regulation": downward_regulation,
                    "response_time": random.uniform(30, 300)
                }
                
                # 写入时序数据库
                timeseries_service.write_vpp_data(
                    vpp_id=vpp.id,
                    data=vpp_data,
                    timestamp=current_time
                )
                
                # 更新PostgreSQL中的当前状态
                vpp.total_capacity = total_capacity
                vpp.available_capacity = available_capacity
                vpp.current_output = total_active_power
            
            self.db.commit()
            logger.info(f"✅ 虚拟电厂聚合数据生成完成: {len(vpps)} 个VPP")
            
        except Exception as e:
            logger.error(f"❌ 生成虚拟电厂数据失败: {e}")
            self.db.rollback()
    
    def generate_market_data(self):
        """生成市场数据"""
        try:
            current_time = datetime.now()
            
            # 模拟市场数据
            base_price = 400  # 基础电价
            hour = current_time.hour
            
            # 根据时间调整电价（峰谷电价）
            if 8 <= hour <= 11 or 18 <= hour <= 21:  # 高峰期
                price_factor = 1.3
            elif 22 <= hour <= 6:  # 低谷期
                price_factor = 0.7
            else:  # 平时期
                price_factor = 1.0
            
            electricity_price = base_price * price_factor * (1 + random.gauss(0, 0.1))
            
            # 模拟需求和供应
            base_demand = 5000 + 2000 * math.sin((hour - 6) * math.pi / 12)
            demand = max(0, base_demand + random.gauss(0, 500))
            
            supply = demand * random.uniform(0.95, 1.05)
            
            # 负荷预测
            load_forecast = demand * random.uniform(0.98, 1.02)
            
            # 可再生能源比例
            renewable_ratio = random.uniform(0.2, 0.6)
            
            market_data = {
                "electricity_price": electricity_price,
                "demand": demand,
                "supply": supply,
                "load_forecast": load_forecast,
                "renewable_ratio": renewable_ratio
            }
            
            # 写入时序数据库
            timeseries_service.write_market_data(market_data, current_time)
            
            logger.info(f"✅ 市场数据生成完成: 电价={electricity_price:.2f}元/MWh, 需求={demand:.0f}MW")
            
        except Exception as e:
            logger.error(f"❌ 生成市场数据失败: {e}")
    
    def run(self):
        """运行守护进程"""
        logger.info("🚀 启动虚拟电厂数据生成守护进程")
        self.running = True
        
        try:
            while self.running:
                start_time = time.time()
                
                # 生成电站数据
                self.generate_station_data()
                
                # 生成虚拟电厂数据
                self.generate_vpp_data()
                
                # 定期生成市场数据
                if (datetime.now() - self.last_market_update).seconds >= self.market_update_interval:
                    self.generate_market_data()
                    self.last_market_update = datetime.now()
                
                # 计算执行时间
                execution_time = time.time() - start_time
                logger.info(f"数据生成周期完成，耗时: {execution_time:.2f}秒")
                
                # 等待下次执行
                sleep_time = max(0, self.update_interval - execution_time)
                time.sleep(sleep_time)
                
        except KeyboardInterrupt:
            logger.info("收到中断信号，停止服务")
        except Exception as e:
            logger.error(f"守护进程运行错误: {e}")
        finally:
            self.cleanup()
    
    def stop(self):
        """停止守护进程"""
        self.running = False
    
    def cleanup(self):
        """清理资源"""
        logger.info("清理资源...")
        if self.db:
            self.db.close()
        timeseries_service.close()
        logger.info("🛑 虚拟电厂数据生成守护进程已停止")


def main():
    """主函数"""
    daemon = DataGeneratorDaemon()
    daemon.run()


if __name__ == "__main__":
    main()
