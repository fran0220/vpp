#!/usr/bin/env python3
"""
完整的虚拟电厂数据生成器
根据RPD.md需求生成所有类型的数据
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
import json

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
        logging.FileHandler('/var/log/powertrading/comprehensive_data_generator.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)


class ComprehensiveDataGenerator:
    """完整的数据生成器 - 包含RPD.md中要求的所有数据类型"""
    
    def __init__(self):
        self.db = SessionLocal()
        self.running = False
        
        # 设置上海时区
        self.timezone = pytz.timezone('Asia/Shanghai')
        
        # 更新间隔（符合浙江交易中心要求）
        self.station_update_interval = 30  # 30秒 - 电站实时数据
        self.market_update_interval = 900  # 15分钟 - 市场数据（符合浙江交易中心时间粒度）
        self.trading_update_interval = 300  # 5分钟 - 交易数据
        self.risk_update_interval = 60  # 1分钟 - 风险数据
        self.auxiliary_update_interval = 1800  # 30分钟 - 辅助服务数据
        self.forecast_update_interval = 3600  # 1小时 - 预测数据
        
        # 记录最后更新时间
        current_time = datetime.now(self.timezone)
        self.last_station_update = current_time
        self.last_market_update = current_time
        self.last_trading_update = current_time
        self.last_risk_update = current_time
        self.last_auxiliary_update = current_time
        self.last_forecast_update = current_time
        
        # 电站特性参数
        self.station_characteristics = {
            PowerStationType.THERMAL: {
                "base_efficiency": 0.45, "efficiency_variance": 0.05,
                "output_stability": 0.95, "response_time": 300,
                "min_output_ratio": 0.3, "cost_per_mwh": 350,
                "fuel_type": "coal", "emission_factor": 0.82  # tCO2/MWh
            },
            PowerStationType.HYDRO: {
                "base_efficiency": 0.90, "efficiency_variance": 0.02,
                "output_stability": 0.85, "response_time": 60,
                "min_output_ratio": 0.1, "cost_per_mwh": 150,
                "fuel_type": "water", "emission_factor": 0.0
            },
            PowerStationType.WIND: {
                "base_efficiency": 0.35, "efficiency_variance": 0.15,
                "output_stability": 0.60, "response_time": 30,
                "min_output_ratio": 0.0, "cost_per_mwh": 80,
                "fuel_type": "wind", "emission_factor": 0.0
            },
            PowerStationType.SOLAR: {
                "base_efficiency": 0.20, "efficiency_variance": 0.10,
                "output_stability": 0.70, "response_time": 10,
                "min_output_ratio": 0.0, "cost_per_mwh": 100,
                "fuel_type": "solar", "emission_factor": 0.0
            },
            PowerStationType.NUCLEAR: {
                "base_efficiency": 0.33, "efficiency_variance": 0.01,
                "output_stability": 0.98, "response_time": 3600,
                "min_output_ratio": 0.7, "cost_per_mwh": 200,
                "fuel_type": "uranium", "emission_factor": 0.0
            },
            PowerStationType.STORAGE: {
                "base_efficiency": 0.85, "efficiency_variance": 0.05,
                "output_stability": 0.95, "response_time": 5,
                "min_output_ratio": -1.0, "cost_per_mwh": 120,
                "fuel_type": "battery", "emission_factor": 0.0
            }
        }
        
        # 注册信号处理
        signal.signal(signal.SIGTERM, self._signal_handler)
        signal.signal(signal.SIGINT, self._signal_handler)
    
    def _signal_handler(self, signum, frame):
        """信号处理器"""
        logger.info(f"收到信号 {signum}，准备停止服务...")
        self.stop()
    
    def get_current_time(self) -> datetime:
        """获取当前上海时间"""
        return datetime.now(self.timezone)
    
    def simulate_weather_conditions(self) -> Dict:
        """模拟天气条件"""
        current_time = self.get_current_time()
        hour = current_time.hour
        day_of_year = current_time.timetuple().tm_yday
        
        # 季节因子
        season_factor = math.sin(2 * math.pi * day_of_year / 365)
        
        # 模拟日照强度（影响光伏）
        if 6 <= hour <= 18:
            base_solar = math.sin((hour - 6) * math.pi / 12) * 800
            # 考虑季节和天气变化
            solar_irradiance = max(0, base_solar * (0.8 + 0.4 * season_factor) + random.gauss(0, 100))
        else:
            solar_irradiance = 0
        
        # 模拟风速（影响风电）
        base_wind = 8 + 3 * math.sin(hour * math.pi / 12) + 2 * season_factor
        wind_speed = max(0, base_wind + random.gauss(0, 2))
        
        # 模拟温度
        base_temp = 20 + 15 * season_factor + 10 * math.sin((hour - 6) * math.pi / 12)
        temperature = base_temp + random.gauss(0, 3)
        
        # 模拟湿度
        humidity = 60 + 20 * season_factor + random.gauss(0, 15)
        humidity = max(20, min(95, humidity))
        
        # 模拟大气压力
        pressure = 1013.25 + random.gauss(0, 10)
        
        return {
            "solar_irradiance": solar_irradiance,
            "wind_speed": wind_speed,
            "temperature": temperature,
            "humidity": humidity,
            "pressure": pressure,
            "season_factor": season_factor
        }
    
    def generate_market_data(self):
        """生成市场数据 - 符合浙江交易中心要求"""
        try:
            current_time = self.get_current_time()
            hour = current_time.hour
            day_of_week = current_time.weekday()  # 0=Monday, 6=Sunday
            
            # 基础电价（元/MWh）
            base_price = 400
            
            # 峰谷电价机制
            if 8 <= hour <= 11 or 18 <= hour <= 21:  # 高峰期
                price_factor = 1.4
                period_type = "peak"
            elif 22 <= hour <= 6:  # 低谷期
                price_factor = 0.6
                period_type = "valley"
            else:  # 平时期
                price_factor = 1.0
                period_type = "normal"
            
            # 工作日/周末调整
            if day_of_week >= 5:  # 周末
                price_factor *= 0.9
            
            # 日前电价
            day_ahead_price = base_price * price_factor * (1 + random.gauss(0, 0.1))
            
            # 实时电价（相对日前有波动）
            real_time_price = day_ahead_price * (1 + random.gauss(0, 0.05))
            
            # 模拟负荷需求
            base_demand = 8000 + 3000 * math.sin((hour - 6) * math.pi / 12)
            if day_of_week >= 5:  # 周末负荷较低
                base_demand *= 0.8
            demand = max(0, base_demand + random.gauss(0, 500))
            
            # 供应量
            supply = demand * random.uniform(1.02, 1.08)  # 略大于需求
            
            # 负荷预测
            load_forecast_1h = demand * random.uniform(0.98, 1.02)
            load_forecast_24h = demand * random.uniform(0.95, 1.05)
            
            # 可再生能源比例
            renewable_ratio = random.uniform(0.25, 0.65)
            
            # 出清结果
            clearing_price = (day_ahead_price + real_time_price) / 2
            clearing_volume = min(demand, supply)
            
            # 辅助服务价格
            frequency_regulation_price = random.uniform(50, 150)  # 元/MW
            spinning_reserve_price = random.uniform(30, 100)
            peak_shaving_price = random.uniform(80, 200)
            
            market_data = {
                "day_ahead_price": day_ahead_price,
                "real_time_price": real_time_price,
                "clearing_price": clearing_price,
                "clearing_volume": clearing_volume,
                "demand": demand,
                "supply": supply,
                "load_forecast_1h": load_forecast_1h,
                "load_forecast_24h": load_forecast_24h,
                "renewable_ratio": renewable_ratio,
                "period_type": period_type,
                "frequency_regulation_price": frequency_regulation_price,
                "spinning_reserve_price": spinning_reserve_price,
                "peak_shaving_price": peak_shaving_price,
                "market_status": "open" if 9 <= hour <= 17 else "closed"
            }
            
            # 写入时序数据库
            timeseries_service.write_market_data(market_data, current_time)
            
            logger.info(f"✅ 市场数据生成完成: 日前电价={day_ahead_price:.2f}元/MWh, 实时电价={real_time_price:.2f}元/MWh")
            
        except Exception as e:
            logger.error(f"❌ 生成市场数据失败: {e}")
    
    def generate_trading_data(self):
        """生成交易数据"""
        try:
            current_time = self.get_current_time()
            
            # 获取所有虚拟电厂
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()
            
            for vpp in vpps:
                # 报价数据
                bid_segments = []
                base_price = 380 + random.gauss(0, 20)
                
                # 生成分段报价（量-价对）
                for i in range(random.randint(3, 8)):
                    volume = random.uniform(50, 200)  # MW
                    price = base_price + i * random.uniform(10, 30)  # 递增价格
                    bid_segments.append({
                        "volume": volume,
                        "price": price,
                        "segment": i + 1
                    })
                
                # 交易结果
                total_bid_volume = sum(seg["volume"] for seg in bid_segments)
                winning_volume = total_bid_volume * random.uniform(0.6, 0.9)
                winning_price = random.choice(bid_segments)["price"]
                
                # 结算数据
                settlement_amount = winning_volume * winning_price
                deviation_penalty = abs(winning_volume - total_bid_volume) * 10  # 偏差惩罚
                auxiliary_service_fee = winning_volume * random.uniform(5, 15)
                net_revenue = settlement_amount - deviation_penalty + auxiliary_service_fee
                
                trading_data = {
                    "vpp_id": vpp.id,
                    "bid_segments": json.dumps(bid_segments),
                    "total_bid_volume": total_bid_volume,
                    "winning_volume": winning_volume,
                    "winning_price": winning_price,
                    "settlement_amount": settlement_amount,
                    "deviation_penalty": deviation_penalty,
                    "auxiliary_service_fee": auxiliary_service_fee,
                    "net_revenue": net_revenue,
                    "trading_status": random.choice(["pending", "executed", "partial", "cancelled"])
                }
                
                # 写入时序数据库
                timeseries_service.write_trading_data(vpp.id, trading_data, current_time)
            
            logger.info(f"✅ 交易数据生成完成: {len(vpps)} 个VPP")
            
        except Exception as e:
            logger.error(f"❌ 生成交易数据失败: {e}")
    
    def generate_risk_data(self):
        """生成风险数据 - VaR模型"""
        try:
            current_time = self.get_current_time()
            
            # 获取所有虚拟电厂
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()
            
            for vpp in vpps:
                # 模拟持仓数据
                position_value = random.uniform(1000000, 10000000)  # 持仓价值（元）
                
                # VaR计算（简化模型）
                volatility = random.uniform(0.15, 0.35)  # 波动率
                confidence_level = 0.95  # 95%置信度
                time_horizon = 1  # 1天
                
                # 正态分布假设下的VaR
                var_1d_95 = position_value * volatility * 1.645 * math.sqrt(time_horizon)
                var_1d_99 = position_value * volatility * 2.326 * math.sqrt(time_horizon)
                
                # 风险敞口
                market_risk = var_1d_95
                credit_risk = position_value * random.uniform(0.01, 0.05)
                operational_risk = position_value * random.uniform(0.005, 0.02)
                total_risk = market_risk + credit_risk + operational_risk
                
                # 风险等级
                risk_ratio = total_risk / position_value
                if risk_ratio > 0.1:
                    risk_level = "high"
                    alert_triggered = True
                elif risk_ratio > 0.05:
                    risk_level = "medium"
                    alert_triggered = risk_ratio > 0.08  # 8%触发预警
                else:
                    risk_level = "low"
                    alert_triggered = False
                
                risk_data = {
                    "vpp_id": vpp.id,
                    "position_value": position_value,
                    "var_1d_95": var_1d_95,
                    "var_1d_99": var_1d_99,
                    "market_risk": market_risk,
                    "credit_risk": credit_risk,
                    "operational_risk": operational_risk,
                    "total_risk": total_risk,
                    "risk_ratio": risk_ratio,
                    "risk_level": risk_level,
                    "alert_triggered": alert_triggered,
                    "volatility": volatility
                }
                
                # 写入时序数据库
                timeseries_service.write_risk_data(vpp.id, risk_data, current_time)
            
            logger.info(f"✅ 风险数据生成完成: {len(vpps)} 个VPP")
            
        except Exception as e:
            logger.error(f"❌ 生成风险数据失败: {e}")

    def generate_auxiliary_service_data(self):
        """生成辅助服务数据"""
        try:
            current_time = self.get_current_time()

            # 获取所有虚拟电厂
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()

            for vpp in vpps:
                # 调频服务
                frequency_regulation_capacity = random.uniform(50, 200)  # MW
                frequency_regulation_response_time = random.uniform(1, 5)  # 秒
                frequency_regulation_accuracy = random.uniform(0.95, 0.99)  # 精度

                # 旋转备用
                spinning_reserve_capacity = random.uniform(100, 300)  # MW
                spinning_reserve_response_time = random.uniform(10, 60)  # 秒

                # 调峰服务
                peak_shaving_capacity = random.uniform(200, 500)  # MW
                peak_shaving_duration = random.uniform(2, 8)  # 小时

                # 黑启动能力
                black_start_capability = random.choice([True, False])
                black_start_time = random.uniform(5, 30) if black_start_capability else 0  # 分钟

                # 无功支撑
                reactive_power_support = random.uniform(50, 150)  # MVar
                voltage_regulation_range = random.uniform(0.95, 1.05)  # p.u.

                # 服务质量评价
                service_availability = random.uniform(0.95, 0.99)
                response_accuracy = random.uniform(0.90, 0.98)

                auxiliary_data = {
                    "vpp_id": vpp.id,
                    "frequency_regulation_capacity": frequency_regulation_capacity,
                    "frequency_regulation_response_time": frequency_regulation_response_time,
                    "frequency_regulation_accuracy": frequency_regulation_accuracy,
                    "spinning_reserve_capacity": spinning_reserve_capacity,
                    "spinning_reserve_response_time": spinning_reserve_response_time,
                    "peak_shaving_capacity": peak_shaving_capacity,
                    "peak_shaving_duration": peak_shaving_duration,
                    "black_start_capability": black_start_capability,
                    "black_start_time": black_start_time,
                    "reactive_power_support": reactive_power_support,
                    "voltage_regulation_range": voltage_regulation_range,
                    "service_availability": service_availability,
                    "response_accuracy": response_accuracy
                }

                # 写入时序数据库
                timeseries_service.write_auxiliary_service_data(vpp.id, auxiliary_data, current_time)

            logger.info(f"✅ 辅助服务数据生成完成: {len(vpps)} 个VPP")

        except Exception as e:
            logger.error(f"❌ 生成辅助服务数据失败: {e}")

    def generate_forecast_data(self):
        """生成预测数据 - BP神经网络模拟"""
        try:
            current_time = self.get_current_time()

            # 电价预测（未来24小时）
            base_price = 400
            price_forecasts = []

            for hour in range(24):
                future_hour = (current_time.hour + hour) % 24

                # 峰谷电价模式
                if 8 <= future_hour <= 11 or 18 <= future_hour <= 21:
                    price_factor = 1.4
                elif 22 <= future_hour <= 6:
                    price_factor = 0.6
                else:
                    price_factor = 1.0

                # 添加预测误差
                forecast_error = random.gauss(0, 0.05)  # 5%标准差
                predicted_price = base_price * price_factor * (1 + forecast_error)

                price_forecasts.append({
                    "hour": future_hour,
                    "predicted_price": predicted_price,
                    "confidence": random.uniform(0.85, 0.95)
                })

            # 负荷预测
            base_load = 8000
            load_forecasts = []

            for hour in range(24):
                future_hour = (current_time.hour + hour) % 24
                load_pattern = 8000 + 3000 * math.sin((future_hour - 6) * math.pi / 12)

                # 添加预测误差
                forecast_error = random.gauss(0, 0.03)  # 3%标准差
                predicted_load = load_pattern * (1 + forecast_error)

                load_forecasts.append({
                    "hour": future_hour,
                    "predicted_load": predicted_load,
                    "confidence": random.uniform(0.90, 0.98)
                })

            # 可再生能源出力预测
            renewable_forecasts = []
            weather = self.simulate_weather_conditions()

            for hour in range(24):
                future_hour = (current_time.hour + hour) % 24

                # 风电预测
                wind_forecast = random.uniform(0.2, 0.8) * weather["wind_speed"] * 100

                # 光伏预测
                if 6 <= future_hour <= 18:
                    solar_forecast = math.sin((future_hour - 6) * math.pi / 12) * weather["solar_irradiance"] * 0.2
                else:
                    solar_forecast = 0

                renewable_forecasts.append({
                    "hour": future_hour,
                    "wind_forecast": wind_forecast,
                    "solar_forecast": solar_forecast,
                    "total_renewable": wind_forecast + solar_forecast
                })

            forecast_data = {
                "price_forecasts": json.dumps(price_forecasts),
                "load_forecasts": json.dumps(load_forecasts),
                "renewable_forecasts": json.dumps(renewable_forecasts),
                "forecast_horizon": 24,  # 小时
                "model_type": "BP_neural_network",
                "model_accuracy": random.uniform(0.85, 0.95)
            }

            # 写入时序数据库
            timeseries_service.write_forecast_data(forecast_data, current_time)

            logger.info(f"✅ 预测数据生成完成: 24小时电价、负荷、可再生能源预测")

        except Exception as e:
            logger.error(f"❌ 生成预测数据失败: {e}")

    def generate_compliance_data(self):
        """生成合规数据 - 浙江政策要求"""
        try:
            current_time = self.get_current_time()

            # 获取所有虚拟电厂
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()

            for vpp in vpps:
                # 动态评级数据
                capability_score = random.uniform(70, 95)  # 能力建设评分
                response_score = random.uniform(75, 98)  # 响应执行评分
                overall_rating = capability_score * 0.3 + response_score * 0.7  # 综合评级

                # 评级等级
                if overall_rating >= 90:
                    rating_level = "A"
                elif overall_rating >= 80:
                    rating_level = "B"
                elif overall_rating >= 70:
                    rating_level = "C"
                else:
                    rating_level = "D"

                # 资源"四可"认证
                observable = random.choice([True, False])  # 可观
                measurable = random.choice([True, False])  # 可测
                adjustable = random.choice([True, False])  # 可调
                controllable = random.choice([True, False])  # 可控

                four_capabilities_score = sum([observable, measurable, adjustable, controllable]) / 4 * 100

                # 合规状态
                compliance_status = "compliant" if rating_level in ["A", "B"] else "non_compliant"

                # 第三方主体注册状态
                registration_status = random.choice(["registered", "pending", "rejected"])

                # 辅助服务市场参与资格
                auxiliary_market_eligible = rating_level in ["A", "B"]

                compliance_data = {
                    "vpp_id": vpp.id,
                    "capability_score": capability_score,
                    "response_score": response_score,
                    "overall_rating": overall_rating,
                    "rating_level": rating_level,
                    "observable": observable,
                    "measurable": measurable,
                    "adjustable": adjustable,
                    "controllable": controllable,
                    "four_capabilities_score": four_capabilities_score,
                    "compliance_status": compliance_status,
                    "registration_status": registration_status,
                    "auxiliary_market_eligible": auxiliary_market_eligible,
                    "last_assessment_date": current_time.isoformat()
                }

                # 写入时序数据库
                timeseries_service.write_compliance_data(vpp.id, compliance_data, current_time)

            logger.info(f"✅ 合规数据生成完成: {len(vpps)} 个VPP")

        except Exception as e:
            logger.error(f"❌ 生成合规数据失败: {e}")

    def run(self):
        """运行完整数据生成器"""
        logger.info("🚀 启动完整虚拟电厂数据生成服务")
        self.running = True

        try:
            while self.running:
                start_time = time.time()
                current_time = self.get_current_time()

                # 检查各类数据是否需要更新
                tasks_executed = []

                # 电站数据 - 30秒更新
                if (current_time - self.last_station_update).seconds >= self.station_update_interval:
                    self.generate_station_data()
                    self.generate_vpp_data()
                    self.last_station_update = current_time
                    tasks_executed.append("电站数据")

                # 市场数据 - 15分钟更新
                if (current_time - self.last_market_update).seconds >= self.market_update_interval:
                    self.generate_market_data()
                    self.last_market_update = current_time
                    tasks_executed.append("市场数据")

                # 交易数据 - 5分钟更新
                if (current_time - self.last_trading_update).seconds >= self.trading_update_interval:
                    self.generate_trading_data()
                    self.last_trading_update = current_time
                    tasks_executed.append("交易数据")

                # 风险数据 - 1分钟更新
                if (current_time - self.last_risk_update).seconds >= self.risk_update_interval:
                    self.generate_risk_data()
                    self.last_risk_update = current_time
                    tasks_executed.append("风险数据")

                # 辅助服务数据 - 30分钟更新
                if (current_time - self.last_auxiliary_update).seconds >= self.auxiliary_update_interval:
                    self.generate_auxiliary_service_data()
                    self.generate_compliance_data()  # 合规数据一起更新
                    self.last_auxiliary_update = current_time
                    tasks_executed.append("辅助服务数据")

                # 预测数据 - 1小时更新
                if (current_time - self.last_forecast_update).seconds >= self.forecast_update_interval:
                    self.generate_forecast_data()
                    self.last_forecast_update = current_time
                    tasks_executed.append("预测数据")

                # 计算执行时间
                execution_time = time.time() - start_time

                if tasks_executed:
                    logger.info(f"数据生成完成: {', '.join(tasks_executed)}, 耗时: {execution_time:.2f}秒")

                # 等待下次执行（最小间隔10秒）
                sleep_time = max(10, min(self.station_update_interval - execution_time, 10))
                time.sleep(sleep_time)

        except KeyboardInterrupt:
            logger.info("收到中断信号，停止服务")
        except Exception as e:
            logger.error(f"数据生成服务运行错误: {e}")
        finally:
            self.cleanup()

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
            current_time = self.get_current_time()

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

        except Exception as e:
            logger.error(f"❌ 生成电站数据失败: {e}")
            self.db.rollback()

    def calculate_station_output(self, station: PowerStation, weather: Dict) -> Dict:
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

        # 计算碳排放
        carbon_emission = active_power * characteristics["emission_factor"] / 1000  # tCO2/h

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
            "carbon_emission": carbon_emission,
            "temperature": weather["temperature"],
            "humidity": weather["humidity"],
            "wind_speed": weather["wind_speed"],
            "solar_irradiance": weather["solar_irradiance"],
            "pressure": weather["pressure"]
        }

    def generate_vpp_data(self):
        """生成虚拟电厂聚合数据"""
        try:
            # 获取所有活跃的虚拟电厂
            vpps = self.db.query(VirtualPowerPlant).filter(
                VirtualPowerPlant.status == VirtualPowerPlantStatus.ACTIVE
            ).all()

            if not vpps:
                return

            current_time = self.get_current_time()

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
                total_carbon_emission = 0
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
                            revenue = 400 * current_output / 1000
                            emission = current_output * characteristics["emission_factor"] / 1000

                            total_cost += cost * association.weight
                            total_revenue += revenue * association.weight
                            total_carbon_emission += emission * association.weight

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
                    "total_carbon_emission": total_carbon_emission,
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

        except Exception as e:
            logger.error(f"❌ 生成虚拟电厂数据失败: {e}")
            self.db.rollback()

    def stop(self):
        """停止数据生成器"""
        self.running = False

    def cleanup(self):
        """清理资源"""
        logger.info("清理资源...")
        if self.db:
            self.db.close()
        timeseries_service.close()
        logger.info("🛑 完整虚拟电厂数据生成服务已停止")


def main():
    """主函数"""
    generator = ComprehensiveDataGenerator()
    generator.run()


if __name__ == "__main__":
    main()
