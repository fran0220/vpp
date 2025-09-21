"""
虚拟电厂数据模拟器
"""

import random
import math
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_

from app.core.database import get_db, SessionLocal
from app.models.virtual_power_plant import (
    VirtualPowerPlant, PowerStation, VirtualPowerPlantStation,
    StationData, VirtualPowerPlantAggregation,
    PowerStationType, PowerStationStatus, VirtualPowerPlantStatus
)


class VPPDataSimulator:
    """虚拟电厂数据模拟器"""
    
    def __init__(self):
        self.db = SessionLocal()
        self.current_time = datetime.now()
        
        # 不同类型电站的特性参数
        self.station_characteristics = {
            PowerStationType.THERMAL: {
                "base_efficiency": 0.45,
                "efficiency_variance": 0.05,
                "output_stability": 0.95,
                "response_time": 300,  # 秒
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
                "min_output_ratio": -1.0,  # 可以充电
                "cost_per_mwh": 120
            }
        }
    
    def simulate_weather_conditions(self) -> Dict:
        """模拟天气条件"""
        hour = self.current_time.hour
        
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
    
    def calculate_station_output(self, station: PowerStation, weather: Dict) -> Dict:
        """计算电站出力"""
        characteristics = self.station_characteristics.get(
            station.station_type, 
            self.station_characteristics[PowerStationType.THERMAL]
        )
        
        # 基础出力计算
        if station.station_type == PowerStationType.SOLAR:
            # 光伏出力受日照影响
            capacity_factor = weather["solar_irradiance"] / 1000
            capacity_factor = min(1.0, capacity_factor)
        elif station.station_type == PowerStationType.WIND:
            # 风电出力受风速影响
            wind_speed = weather["wind_speed"]
            if wind_speed < 3:
                capacity_factor = 0
            elif wind_speed > 25:
                capacity_factor = 0  # 停机保护
            elif wind_speed > 12:
                capacity_factor = 1.0
            else:
                capacity_factor = (wind_speed - 3) / 9
        else:
            # 其他类型电站相对稳定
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
        
        # 计算无功功率
        reactive_power = active_power * random.uniform(0.1, 0.3)
        
        # 计算电压和电流（简化模型）
        voltage = 35 + random.gauss(0, 1)  # kV
        current = active_power * 1000 / (voltage * math.sqrt(3)) if voltage > 0 else 0  # A
        
        # 计算发电成本
        generation_cost = characteristics["cost_per_mwh"] * (1 + random.gauss(0, 0.1))
        
        # 计算收益（简化）
        market_price = 400 + random.gauss(0, 50)  # 元/MWh
        revenue = active_power * market_price / 1000  # 元/小时
        
        return {
            "active_power": active_power,
            "reactive_power": reactive_power,
            "voltage": voltage,
            "current": current,
            "efficiency": efficiency,
            "availability": 100.0 if station.status == PowerStationStatus.ONLINE else 0.0,
            "capacity_factor": capacity_factor * 100,
            "generation_cost": generation_cost,
            "revenue": revenue,
            "weather": weather
        }
    
    def update_station_data(self, station: PowerStation, weather: Dict):
        """更新电站数据"""
        try:
            output_data = self.calculate_station_output(station, weather)
            
            # 更新电站当前出力
            station.current_output = output_data["active_power"]
            station.efficiency = output_data["efficiency"]
            station.availability = output_data["availability"]
            
            # 创建电站数据记录
            station_data = StationData(
                station_id=station.id,
                timestamp=self.current_time,
                active_power=output_data["active_power"],
                reactive_power=output_data["reactive_power"],
                voltage=output_data["voltage"],
                current=output_data["current"],
                frequency=50.0 + random.gauss(0, 0.1),
                temperature=weather["temperature"],
                humidity=weather["humidity"],
                wind_speed=weather["wind_speed"],
                solar_irradiance=weather["solar_irradiance"],
                efficiency=output_data["efficiency"],
                availability=output_data["availability"],
                capacity_factor=output_data["capacity_factor"],
                generation_cost=output_data["generation_cost"],
                revenue=output_data["revenue"]
            )
            
            self.db.add(station_data)
            
        except Exception as e:
            print(f"更新电站数据失败 {station.name}: {e}")
    
    def calculate_vpp_aggregation(self, vpp: VirtualPowerPlant) -> Dict:
        """计算虚拟电厂聚合数据"""
        try:
            # 获取虚拟电厂的所有活跃电站
            active_associations = self.db.query(VirtualPowerPlantStation, PowerStation).join(
                PowerStation, VirtualPowerPlantStation.station_id == PowerStation.id
            ).filter(
                and_(
                    VirtualPowerPlantStation.vpp_id == vpp.id,
                    VirtualPowerPlantStation.is_active == True
                )
            ).all()
            
            if not active_associations:
                return {
                    "total_active_power": 0,
                    "total_reactive_power": 0,
                    "total_capacity": 0,
                    "available_capacity": 0,
                    "online_stations": 0,
                    "total_stations": 0,
                    "avg_efficiency": 0,
                    "avg_availability": 0,
                    "total_revenue": 0,
                    "total_cost": 0,
                    "net_profit": 0,
                    "upward_regulation": 0,
                    "downward_regulation": 0
                }
            
            # 聚合计算
            total_active_power = 0
            total_reactive_power = 0
            total_capacity = 0
            available_capacity = 0
            online_stations = 0
            total_stations = len(active_associations)
            total_efficiency = 0
            total_availability = 0
            total_revenue = 0
            total_cost = 0
            upward_regulation = 0
            downward_regulation = 0
            
            for association, station in active_associations:
                # 获取最新的电站数据
                latest_data = self.db.query(StationData).filter(
                    StationData.station_id == station.id
                ).order_by(StationData.timestamp.desc()).first()
                
                if latest_data:
                    total_active_power += latest_data.active_power * association.weight
                    total_reactive_power += latest_data.reactive_power * association.weight
                    total_revenue += latest_data.revenue * association.weight
                    total_cost += latest_data.generation_cost * latest_data.active_power / 1000 * association.weight
                    total_efficiency += latest_data.efficiency
                    total_availability += latest_data.availability
                
                total_capacity += station.installed_capacity
                
                if station.status == PowerStationStatus.ONLINE:
                    online_stations += 1
                    available_capacity += station.installed_capacity
                    
                    # 计算调节能力
                    current_output = station.current_output or 0
                    upward_regulation += max(0, station.installed_capacity - current_output)
                    downward_regulation += max(0, current_output - (station.min_output or 0))
            
            # 计算平均值
            avg_efficiency = total_efficiency / total_stations if total_stations > 0 else 0
            avg_availability = total_availability / total_stations if total_stations > 0 else 0
            net_profit = total_revenue - total_cost
            
            return {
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
                "downward_regulation": downward_regulation
            }
            
        except Exception as e:
            print(f"计算虚拟电厂聚合数据失败 {vpp.name}: {e}")
            return {}
    
    def update_vpp_aggregation(self, vpp: VirtualPowerPlant):
        """更新虚拟电厂聚合数据"""
        try:
            aggregation_data = self.calculate_vpp_aggregation(vpp)
            
            if not aggregation_data:
                return
            
            # 更新虚拟电厂基本信息
            vpp.total_capacity = aggregation_data["total_capacity"]
            vpp.available_capacity = aggregation_data["available_capacity"]
            vpp.current_output = aggregation_data["total_active_power"]
            
            # 创建聚合数据记录
            vpp_aggregation = VirtualPowerPlantAggregation(
                vpp_id=vpp.id,
                timestamp=self.current_time,
                total_active_power=aggregation_data["total_active_power"],
                total_reactive_power=aggregation_data["total_reactive_power"],
                total_capacity=aggregation_data["total_capacity"],
                available_capacity=aggregation_data["available_capacity"],
                online_stations=aggregation_data["online_stations"],
                total_stations=aggregation_data["total_stations"],
                avg_efficiency=aggregation_data["avg_efficiency"],
                avg_availability=aggregation_data["avg_availability"],
                total_revenue=aggregation_data["total_revenue"],
                total_cost=aggregation_data["total_cost"],
                net_profit=aggregation_data["net_profit"],
                upward_regulation=aggregation_data["upward_regulation"],
                downward_regulation=aggregation_data["downward_regulation"],
                response_time=random.uniform(30, 300)  # 响应时间
            )
            
            self.db.add(vpp_aggregation)
            
        except Exception as e:
            print(f"更新虚拟电厂聚合数据失败 {vpp.name}: {e}")
    
    def simulate_all_data(self):
        """模拟所有数据"""
        try:
            print(f"🔄 开始数据模拟 - {self.current_time}")
            
            # 模拟天气条件
            weather = self.simulate_weather_conditions()
            
            # 获取所有电站
            stations = self.db.query(PowerStation).all()
            
            # 更新电站数据
            for station in stations:
                self.update_station_data(station, weather)
            
            # 获取所有活跃的虚拟电厂
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()
            
            # 更新虚拟电厂聚合数据
            for vpp in vpps:
                self.update_vpp_aggregation(vpp)
            
            # 提交所有更改
            self.db.commit()
            
            print(f"✅ 数据模拟完成 - 更新了 {len(stations)} 个电站和 {len(vpps)} 个虚拟电厂")
            
        except Exception as e:
            print(f"❌ 数据模拟失败: {e}")
            self.db.rollback()
    
    def close(self):
        """关闭数据库连接"""
        self.db.close()


# 创建全局模拟器实例
vpp_simulator = VPPDataSimulator()
