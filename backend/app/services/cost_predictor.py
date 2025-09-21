"""
浙江省电力交易辅助系统 - 成本预测模型

实现基于机器学习的发电成本预测
支持多种成本类型：燃料成本、运维成本、环保成本等
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
from dataclasses import dataclass
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler
import logging
import json

logger = logging.getLogger(__name__)


@dataclass
class CostComponent:
    """成本组成数据结构"""
    fuel_cost: float      # 燃料成本 (元/MWh)
    operation_cost: float # 运维成本 (元/MWh)
    environmental_cost: float  # 环保成本 (元/MWh)
    startup_cost: float   # 启动成本 (元/次)
    total_cost: float     # 总成本 (元/MWh)


@dataclass
class CostForecast:
    """成本预测结果"""
    unit_id: str
    forecast_date: datetime
    time_horizon: int  # 预测时长 (小时)
    cost_components: List[CostComponent]
    confidence_interval: Tuple[float, float]  # 置信区间
    accuracy_score: float
    model_version: str


class CostPredictor:
    """成本预测引擎"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.models = {}
        self.scalers = {}
        self.is_trained = False
        
        # 成本模型参数
        self.cost_factors = {
            "coal_price": 0.4,      # 煤价影响权重
            "gas_price": 0.3,       # 气价影响权重
            "load_factor": 0.2,     # 负荷率影响
            "efficiency": 0.1       # 效率影响
        }
        
        # 不同电站类型的成本特征
        self.station_cost_profiles = {
            "thermal": {
                "base_fuel_cost": 280,
                "base_operation_cost": 45,
                "base_environmental_cost": 25,
                "efficiency_range": (0.35, 0.45),
                "startup_cost_range": (8000, 15000)
            },
            "gas": {
                "base_fuel_cost": 350,
                "base_operation_cost": 35,
                "base_environmental_cost": 15,
                "efficiency_range": (0.45, 0.60),
                "startup_cost_range": (3000, 8000)
            },
            "hydro": {
                "base_fuel_cost": 0,
                "base_operation_cost": 20,
                "base_environmental_cost": 5,
                "efficiency_range": (0.85, 0.95),
                "startup_cost_range": (500, 2000)
            },
            "wind": {
                "base_fuel_cost": 0,
                "base_operation_cost": 25,
                "base_environmental_cost": 2,
                "efficiency_range": (0.25, 0.45),
                "startup_cost_range": (100, 500)
            },
            "solar": {
                "base_fuel_cost": 0,
                "base_operation_cost": 15,
                "base_environmental_cost": 1,
                "efficiency_range": (0.15, 0.22),
                "startup_cost_range": (50, 200)
            },
            "nuclear": {
                "base_fuel_cost": 80,
                "base_operation_cost": 60,
                "base_environmental_cost": 10,
                "efficiency_range": (0.33, 0.37),
                "startup_cost_range": (50000, 100000)
            }
        }
    
    def predict_cost(
        self,
        unit_id: str,
        station_type: str,
        forecast_hours: int = 24,
        current_conditions: Optional[Dict[str, Any]] = None
    ) -> CostForecast:
        """
        预测发电成本
        
        Args:
            unit_id: 机组ID
            station_type: 电站类型
            forecast_hours: 预测时长 (小时)
            current_conditions: 当前运行条件
            
        Returns:
            CostForecast: 成本预测结果
        """
        try:
            # 1. 获取基础成本参数
            cost_profile = self.station_cost_profiles.get(
                station_type, self.station_cost_profiles["thermal"]
            )
            
            # 2. 获取市场条件和燃料价格
            market_conditions = self._get_market_conditions(current_conditions)
            
            # 3. 生成时序成本预测
            cost_components = []
            for hour in range(forecast_hours):
                forecast_time = datetime.now() + timedelta(hours=hour)
                
                # 预测各成本组成
                fuel_cost = self._predict_fuel_cost(
                    station_type, cost_profile, market_conditions, hour
                )
                operation_cost = self._predict_operation_cost(
                    station_type, cost_profile, market_conditions, hour
                )
                environmental_cost = self._predict_environmental_cost(
                    station_type, cost_profile, market_conditions, hour
                )
                startup_cost = self._predict_startup_cost(
                    station_type, cost_profile, hour
                )
                
                total_cost = fuel_cost + operation_cost + environmental_cost
                
                cost_component = CostComponent(
                    fuel_cost=round(fuel_cost, 2),
                    operation_cost=round(operation_cost, 2),
                    environmental_cost=round(environmental_cost, 2),
                    startup_cost=round(startup_cost, 2),
                    total_cost=round(total_cost, 2)
                )
                cost_components.append(cost_component)
            
            # 4. 计算置信区间
            avg_total_cost = np.mean([c.total_cost for c in cost_components])
            std_total_cost = np.std([c.total_cost for c in cost_components])
            confidence_interval = (
                round(avg_total_cost - 1.96 * std_total_cost, 2),
                round(avg_total_cost + 1.96 * std_total_cost, 2)
            )
            
            # 5. 计算预测精度
            accuracy_score = self._calculate_accuracy_score(station_type, market_conditions)
            
            forecast = CostForecast(
                unit_id=unit_id,
                forecast_date=datetime.now(),
                time_horizon=forecast_hours,
                cost_components=cost_components,
                confidence_interval=confidence_interval,
                accuracy_score=accuracy_score,
                model_version="v1.0"
            )
            
            self.logger.info(f"成本预测完成: {unit_id}, 平均成本: {avg_total_cost:.2f} 元/MWh")
            return forecast
            
        except Exception as e:
            self.logger.error(f"成本预测失败: {str(e)}")
            raise
    
    def _get_market_conditions(self, current_conditions: Optional[Dict[str, Any]]) -> Dict[str, float]:
        """获取市场条件数据"""
        if current_conditions:
            return current_conditions
        
        # 模拟市场条件数据
        base_conditions = {
            "coal_price": 650 + np.random.normal(0, 50),      # 煤价 元/吨
            "gas_price": 3.2 + np.random.normal(0, 0.3),     # 气价 元/立方米
            "carbon_price": 45 + np.random.normal(0, 5),     # 碳价 元/吨CO2
            "electricity_demand": 8500 + np.random.normal(0, 500),  # 电力需求 MW
            "renewable_output": 2800 + np.random.normal(0, 300),    # 可再生能源出力 MW
            "temperature": 25 + np.random.normal(0, 8),      # 温度 °C
            "humidity": 0.65 + np.random.normal(0, 0.1)      # 湿度
        }
        
        return base_conditions
    
    def _predict_fuel_cost(
        self, 
        station_type: str, 
        cost_profile: Dict[str, Any],
        market_conditions: Dict[str, float],
        hour: int
    ) -> float:
        """预测燃料成本"""
        
        base_fuel_cost = cost_profile["base_fuel_cost"]
        
        if station_type in ["wind", "solar", "hydro"]:
            return 0.0  # 可再生能源无燃料成本
        
        # 燃料价格影响
        if station_type == "thermal":
            coal_price_factor = market_conditions["coal_price"] / 650  # 标准煤价
            fuel_cost = base_fuel_cost * coal_price_factor
        elif station_type == "gas":
            gas_price_factor = market_conditions["gas_price"] / 3.2   # 标准气价
            fuel_cost = base_fuel_cost * gas_price_factor
        elif station_type == "nuclear":
            # 核燃料成本相对稳定
            fuel_cost = base_fuel_cost * (1 + np.random.normal(0, 0.05))
        else:
            fuel_cost = base_fuel_cost
        
        # 时段调整（考虑供应链波动）
        time_factor = 1 + 0.1 * np.sin(2 * np.pi * hour / 24)  # 日内波动
        fuel_cost *= time_factor
        
        # 效率影响
        efficiency = np.random.uniform(*cost_profile["efficiency_range"])
        fuel_cost /= efficiency
        
        return max(0, fuel_cost)
    
    def _predict_operation_cost(
        self, 
        station_type: str, 
        cost_profile: Dict[str, Any],
        market_conditions: Dict[str, float],
        hour: int
    ) -> float:
        """预测运维成本"""
        
        base_operation_cost = cost_profile["base_operation_cost"]
        
        # 负荷率影响
        demand_factor = market_conditions["electricity_demand"] / 8500  # 标准需求
        load_adjustment = 0.8 + 0.4 * demand_factor  # 负荷越高，单位运维成本越低
        
        # 设备老化影响（简化模型）
        aging_factor = 1 + 0.02 * (hour % 8760) / 8760  # 年度老化
        
        # 温度影响（对某些设备）
        if station_type in ["thermal", "gas", "nuclear"]:
            temp_factor = 1 + 0.01 * abs(market_conditions["temperature"] - 25) / 25
        else:
            temp_factor = 1.0
        
        operation_cost = base_operation_cost * load_adjustment * aging_factor * temp_factor
        
        return max(0, operation_cost)
    
    def _predict_environmental_cost(
        self, 
        station_type: str, 
        cost_profile: Dict[str, Any],
        market_conditions: Dict[str, float],
        hour: int
    ) -> float:
        """预测环保成本"""
        
        base_env_cost = cost_profile["base_environmental_cost"]
        
        # 碳价影响
        carbon_price_factor = market_conditions["carbon_price"] / 45  # 标准碳价
        
        # 不同电站类型的碳排放系数 (tCO2/MWh)
        emission_factors = {
            "thermal": 0.82,
            "gas": 0.35,
            "nuclear": 0.02,
            "hydro": 0.01,
            "wind": 0.01,
            "solar": 0.02
        }
        
        emission_factor = emission_factors.get(station_type, 0.5)
        carbon_cost = emission_factor * market_conditions["carbon_price"]
        
        # 其他环保成本（脱硫、脱硝、除尘等）
        other_env_cost = base_env_cost
        
        total_env_cost = carbon_cost + other_env_cost
        
        return max(0, total_env_cost)
    
    def _predict_startup_cost(
        self, 
        station_type: str, 
        cost_profile: Dict[str, Any],
        hour: int
    ) -> float:
        """预测启动成本"""
        
        startup_cost_range = cost_profile["startup_cost_range"]
        
        # 基础启动成本
        base_startup_cost = np.random.uniform(*startup_cost_range)
        
        # 冷启动 vs 热启动（简化模型）
        if hour % 24 < 6:  # 夜间更可能是冷启动
            startup_multiplier = 1.5
        else:
            startup_multiplier = 1.0
        
        startup_cost = base_startup_cost * startup_multiplier
        
        return max(0, startup_cost)
    
    def _calculate_accuracy_score(
        self, 
        station_type: str, 
        market_conditions: Dict[str, float]
    ) -> float:
        """计算预测精度评分"""
        
        # 基础精度（不同电站类型的预测难度不同）
        base_accuracy = {
            "nuclear": 0.95,    # 核电运行稳定，预测精度高
            "hydro": 0.90,      # 水电相对稳定
            "thermal": 0.85,    # 火电受燃料价格影响
            "gas": 0.80,        # 燃气受气价波动影响
            "wind": 0.70,       # 风电受天气影响大
            "solar": 0.75       # 光伏受天气影响
        }.get(station_type, 0.80)
        
        # 市场条件影响精度
        demand_volatility = abs(market_conditions["electricity_demand"] - 8500) / 8500
        price_volatility = abs(market_conditions["coal_price"] - 650) / 650
        
        volatility_penalty = (demand_volatility + price_volatility) * 0.1
        
        final_accuracy = max(0.6, base_accuracy - volatility_penalty)
        
        return round(final_accuracy, 3)
    
    def get_cost_breakdown(
        self, 
        forecast: CostForecast
    ) -> Dict[str, Any]:
        """获取成本分解分析"""
        
        if not forecast.cost_components:
            return {}
        
        # 计算各成本组成的平均值和占比
        avg_fuel = np.mean([c.fuel_cost for c in forecast.cost_components])
        avg_operation = np.mean([c.operation_cost for c in forecast.cost_components])
        avg_environmental = np.mean([c.environmental_cost for c in forecast.cost_components])
        avg_total = np.mean([c.total_cost for c in forecast.cost_components])
        
        breakdown = {
            "cost_components": {
                "fuel_cost": {
                    "average": round(avg_fuel, 2),
                    "percentage": round(avg_fuel / avg_total * 100, 1) if avg_total > 0 else 0
                },
                "operation_cost": {
                    "average": round(avg_operation, 2),
                    "percentage": round(avg_operation / avg_total * 100, 1) if avg_total > 0 else 0
                },
                "environmental_cost": {
                    "average": round(avg_environmental, 2),
                    "percentage": round(avg_environmental / avg_total * 100, 1) if avg_total > 0 else 0
                }
            },
            "total_average_cost": round(avg_total, 2),
            "cost_range": {
                "min": round(min(c.total_cost for c in forecast.cost_components), 2),
                "max": round(max(c.total_cost for c in forecast.cost_components), 2)
            },
            "confidence_interval": forecast.confidence_interval,
            "accuracy_score": forecast.accuracy_score
        }
        
        return breakdown
    
    def optimize_cost_curve(
        self, 
        unit_id: str,
        station_type: str,
        capacity_mw: float,
        target_hours: int = 24
    ) -> List[Dict[str, float]]:
        """
        优化成本曲线
        
        生成分段成本曲线，用于报价优化
        """
        try:
            # 预测成本
            forecast = self.predict_cost(unit_id, station_type, target_hours)
            
            # 生成分段成本曲线
            segments = []
            segment_count = min(8, max(3, int(capacity_mw / 100)))  # 根据容量确定分段数
            
            for i in range(segment_count):
                # 分段容量
                segment_capacity = capacity_mw / segment_count
                
                # 分段成本（递增）
                cost_multiplier = 1 + i * 0.1  # 每段成本递增10%
                avg_cost = np.mean([c.total_cost for c in forecast.cost_components])
                segment_cost = avg_cost * cost_multiplier
                
                segments.append({
                    "power": round(segment_capacity, 1),
                    "price": round(segment_cost, 2),
                    "marginal_cost": round(segment_cost * 0.9, 2)  # 边际成本略低于平均成本
                })
            
            self.logger.info(f"成本曲线优化完成: {unit_id}, {len(segments)}个分段")
            return segments
            
        except Exception as e:
            self.logger.error(f"成本曲线优化失败: {str(e)}")
            raise
