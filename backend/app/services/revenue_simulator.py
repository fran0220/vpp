"""
浙江省电力交易辅助系统 - 收益模拟引擎

实现多场景收益预测、蒙特卡洛模拟、敏感性分析等功能
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
from dataclasses import dataclass
from scipy import stats
import logging

logger = logging.getLogger(__name__)


@dataclass
class RevenueScenario:
    """收益场景"""
    scenario_id: str
    name: str
    description: str
    probability: float
    price_multiplier: float
    volume_multiplier: float
    cost_multiplier: float


@dataclass
class RevenueComponent:
    """收益组成"""
    energy_revenue: float      # 电能收益
    capacity_revenue: float    # 容量收益
    auxiliary_revenue: float   # 辅助服务收益
    total_cost: float         # 总成本
    net_revenue: float        # 净收益
    profit_margin: float      # 利润率


@dataclass
class SimulationResult:
    """模拟结果"""
    simulation_id: str
    unit_id: str
    simulation_date: datetime
    time_horizon: int
    scenarios: List[RevenueScenario]
    revenue_components: List[RevenueComponent]
    statistics: Dict[str, float]
    risk_metrics: Dict[str, float]
    confidence_intervals: Dict[str, Tuple[float, float]]


class RevenueSimulator:
    """收益模拟引擎"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        
        # 市场参数配置
        self.market_params = {
            "base_energy_price": 520.0,     # 基础电价 (元/MWh)
            "capacity_price": 45.0,         # 容量价格 (元/kW·月)
            "auxiliary_service_rate": 0.15, # 辅助服务费率
            "price_volatility": 0.15,       # 价格波动率
            "demand_volatility": 0.08       # 需求波动率
        }
        
        # 预定义场景
        self.predefined_scenarios = [
            RevenueScenario(
                scenario_id="normal",
                name="正常情景",
                description="市场正常运行，价格和需求稳定",
                probability=0.6,
                price_multiplier=1.0,
                volume_multiplier=1.0,
                cost_multiplier=1.0
            ),
            RevenueScenario(
                scenario_id="high_demand",
                name="高需求情景",
                description="电力需求增长，价格上涨",
                probability=0.2,
                price_multiplier=1.3,
                volume_multiplier=1.2,
                cost_multiplier=1.1
            ),
            RevenueScenario(
                scenario_id="low_demand",
                name="低需求情景",
                description="电力需求下降，价格下跌",
                probability=0.15,
                price_multiplier=0.8,
                volume_multiplier=0.7,
                cost_multiplier=0.9
            ),
            RevenueScenario(
                scenario_id="crisis",
                name="危机情景",
                description="市场危机，价格剧烈波动",
                probability=0.05,
                price_multiplier=0.6,
                volume_multiplier=0.5,
                cost_multiplier=1.2
            )
        ]
    
    def simulate_revenue(
        self,
        unit_id: str,
        capacity_mw: float,
        cost_curve: List[Dict[str, float]],
        time_horizon_days: int = 30,
        simulation_runs: int = 1000,
        custom_scenarios: Optional[List[RevenueScenario]] = None
    ) -> SimulationResult:
        """
        执行收益模拟
        
        Args:
            unit_id: 机组ID
            capacity_mw: 装机容量 (MW)
            cost_curve: 成本曲线
            time_horizon_days: 模拟时间范围 (天)
            simulation_runs: 模拟次数
            custom_scenarios: 自定义场景
            
        Returns:
            SimulationResult: 模拟结果
        """
        try:
            simulation_id = f"sim-{unit_id}-{int(datetime.now().timestamp())}"
            
            # 使用自定义场景或预定义场景
            scenarios = custom_scenarios or self.predefined_scenarios
            
            # 执行蒙特卡洛模拟
            simulation_results = []
            
            for run in range(simulation_runs):
                # 随机选择场景
                scenario = np.random.choice(
                    scenarios,
                    p=[s.probability for s in scenarios]
                )
                
                # 生成随机市场条件
                market_conditions = self._generate_market_conditions(scenario, time_horizon_days)
                
                # 计算收益组成
                revenue_component = self._calculate_revenue_component(
                    capacity_mw, cost_curve, market_conditions, scenario
                )
                
                simulation_results.append(revenue_component)
            
            # 计算统计指标
            statistics = self._calculate_statistics(simulation_results)
            
            # 计算风险指标
            risk_metrics = self._calculate_risk_metrics(simulation_results)
            
            # 计算置信区间
            confidence_intervals = self._calculate_confidence_intervals(simulation_results)
            
            result = SimulationResult(
                simulation_id=simulation_id,
                unit_id=unit_id,
                simulation_date=datetime.now(),
                time_horizon=time_horizon_days,
                scenarios=scenarios,
                revenue_components=simulation_results,
                statistics=statistics,
                risk_metrics=risk_metrics,
                confidence_intervals=confidence_intervals
            )
            
            self.logger.info(f"收益模拟完成: {simulation_id}, 模拟次数: {simulation_runs}")
            return result
            
        except Exception as e:
            self.logger.error(f"收益模拟失败: {str(e)}")
            raise
    
    def sensitivity_analysis(
        self,
        unit_id: str,
        capacity_mw: float,
        cost_curve: List[Dict[str, float]],
        sensitivity_factors: List[str] = None
    ) -> Dict[str, Any]:
        """
        敏感性分析
        
        分析不同因素对收益的影响程度
        """
        try:
            if sensitivity_factors is None:
                sensitivity_factors = ["price", "volume", "cost", "volatility"]
            
            base_scenario = self.predefined_scenarios[0]  # 正常情景作为基准
            base_conditions = self._generate_market_conditions(base_scenario, 30)
            base_revenue = self._calculate_revenue_component(
                capacity_mw, cost_curve, base_conditions, base_scenario
            )
            
            sensitivity_results = {}
            
            for factor in sensitivity_factors:
                factor_results = []
                
                # 测试不同的变化幅度
                change_ranges = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]
                
                for change in change_ranges:
                    # 创建修改后的场景
                    modified_scenario = self._modify_scenario(base_scenario, factor, change)
                    modified_conditions = self._generate_market_conditions(modified_scenario, 30)
                    
                    modified_revenue = self._calculate_revenue_component(
                        capacity_mw, cost_curve, modified_conditions, modified_scenario
                    )
                    
                    revenue_change = (modified_revenue.net_revenue - base_revenue.net_revenue) / base_revenue.net_revenue
                    
                    factor_results.append({
                        "factor_change": change,
                        "revenue_change": round(revenue_change, 4),
                        "net_revenue": round(modified_revenue.net_revenue, 2)
                    })
                
                # 计算敏感性系数
                changes = [r["factor_change"] for r in factor_results]
                revenue_changes = [r["revenue_change"] for r in factor_results]
                
                # 线性回归计算敏感性
                if len(changes) > 1:
                    sensitivity_coeff = np.polyfit(changes, revenue_changes, 1)[0]
                else:
                    sensitivity_coeff = 0
                
                sensitivity_results[factor] = {
                    "sensitivity_coefficient": round(sensitivity_coeff, 4),
                    "impact_level": "高" if abs(sensitivity_coeff) > 1.5 else "中" if abs(sensitivity_coeff) > 0.5 else "低",
                    "detailed_results": factor_results
                }
            
            # 排序敏感性因素
            sorted_factors = sorted(
                sensitivity_results.items(),
                key=lambda x: abs(x[1]["sensitivity_coefficient"]),
                reverse=True
            )
            
            result = {
                "unit_id": unit_id,
                "base_revenue": round(base_revenue.net_revenue, 2),
                "sensitivity_analysis": sensitivity_results,
                "factor_ranking": [
                    {
                        "factor": factor,
                        "sensitivity": data["sensitivity_coefficient"],
                        "impact_level": data["impact_level"]
                    }
                    for factor, data in sorted_factors
                ],
                "analysis_date": datetime.now().isoformat()
            }
            
            return result
            
        except Exception as e:
            self.logger.error(f"敏感性分析失败: {str(e)}")
            raise
    
    def scenario_comparison(
        self,
        unit_id: str,
        capacity_mw: float,
        cost_curve: List[Dict[str, float]],
        scenarios: List[RevenueScenario]
    ) -> Dict[str, Any]:
        """
        场景对比分析
        
        比较不同场景下的收益表现
        """
        try:
            scenario_results = []
            
            for scenario in scenarios:
                # 生成场景市场条件
                market_conditions = self._generate_market_conditions(scenario, 30)
                
                # 计算收益
                revenue_component = self._calculate_revenue_component(
                    capacity_mw, cost_curve, market_conditions, scenario
                )
                
                scenario_results.append({
                    "scenario_id": scenario.scenario_id,
                    "scenario_name": scenario.name,
                    "probability": scenario.probability,
                    "energy_revenue": revenue_component.energy_revenue,
                    "capacity_revenue": revenue_component.capacity_revenue,
                    "auxiliary_revenue": revenue_component.auxiliary_revenue,
                    "total_cost": revenue_component.total_cost,
                    "net_revenue": revenue_component.net_revenue,
                    "profit_margin": revenue_component.profit_margin
                })
            
            # 计算期望收益
            expected_revenue = sum(
                result["net_revenue"] * result["probability"]
                for result in scenario_results
            )
            
            # 找出最佳和最差场景
            best_scenario = max(scenario_results, key=lambda x: x["net_revenue"])
            worst_scenario = min(scenario_results, key=lambda x: x["net_revenue"])
            
            result = {
                "unit_id": unit_id,
                "scenario_results": scenario_results,
                "summary": {
                    "expected_revenue": round(expected_revenue, 2),
                    "best_scenario": {
                        "name": best_scenario["scenario_name"],
                        "net_revenue": best_scenario["net_revenue"]
                    },
                    "worst_scenario": {
                        "name": worst_scenario["scenario_name"],
                        "net_revenue": worst_scenario["net_revenue"]
                    },
                    "revenue_range": round(best_scenario["net_revenue"] - worst_scenario["net_revenue"], 2)
                },
                "comparison_date": datetime.now().isoformat()
            }
            
            return result
            
        except Exception as e:
            self.logger.error(f"场景对比分析失败: {str(e)}")
            raise
    
    def _generate_market_conditions(
        self, 
        scenario: RevenueScenario, 
        days: int
    ) -> Dict[str, List[float]]:
        """生成市场条件数据"""
        
        # 基础价格序列
        base_price = self.market_params["base_energy_price"] * scenario.price_multiplier
        price_volatility = self.market_params["price_volatility"]
        
        prices = []
        volumes = []
        
        for day in range(days):
            # 生成日内24小时价格
            daily_prices = []
            daily_volumes = []
            
            for hour in range(24):
                # 考虑峰谷差异
                if 9 <= hour <= 11 or 19 <= hour <= 21:  # 峰时
                    hour_factor = 1.4
                elif 23 <= hour or hour <= 6:  # 谷时
                    hour_factor = 0.7
                else:  # 平时
                    hour_factor = 1.0
                
                # 价格随机游走
                price = base_price * hour_factor * (1 + np.random.normal(0, price_volatility))
                daily_prices.append(max(0, price))
                
                # 容量因子
                base_capacity_factor = 0.8 * scenario.volume_multiplier
                capacity_factor = base_capacity_factor * (1 + np.random.normal(0, 0.1))
                daily_volumes.append(max(0, min(1, capacity_factor)))
            
            prices.extend(daily_prices)
            volumes.extend(daily_volumes)
        
        return {
            "prices": prices,
            "capacity_factors": volumes,
            "auxiliary_prices": [p * 0.1 for p in prices]  # 辅助服务价格为电价的10%
        }
    
    def _calculate_revenue_component(
        self,
        capacity_mw: float,
        cost_curve: List[Dict[str, float]],
        market_conditions: Dict[str, List[float]],
        scenario: RevenueScenario
    ) -> RevenueComponent:
        """计算收益组成"""
        
        prices = market_conditions["prices"]
        capacity_factors = market_conditions["capacity_factors"]
        auxiliary_prices = market_conditions["auxiliary_prices"]
        
        # 计算电能收益
        energy_revenue = 0
        for price, cf in zip(prices, capacity_factors):
            hourly_output = capacity_mw * cf
            energy_revenue += hourly_output * price
        
        # 计算容量收益 (月度)
        capacity_revenue = capacity_mw * self.market_params["capacity_price"] * (len(prices) / 24 / 30)
        
        # 计算辅助服务收益
        auxiliary_revenue = sum(
            capacity_mw * cf * aux_price * self.market_params["auxiliary_service_rate"]
            for cf, aux_price in zip(capacity_factors, auxiliary_prices)
        )
        
        # 计算总成本
        if cost_curve:
            avg_cost = sum(segment["price"] for segment in cost_curve) / len(cost_curve)
        else:
            avg_cost = 400  # 默认成本
        
        avg_cost *= scenario.cost_multiplier
        
        total_output = sum(capacity_mw * cf for cf in capacity_factors)
        total_cost = total_output * avg_cost
        
        # 计算净收益
        total_revenue = energy_revenue + capacity_revenue + auxiliary_revenue
        net_revenue = total_revenue - total_cost
        
        # 计算利润率
        profit_margin = (net_revenue / total_revenue) if total_revenue > 0 else 0
        
        return RevenueComponent(
            energy_revenue=round(energy_revenue, 2),
            capacity_revenue=round(capacity_revenue, 2),
            auxiliary_revenue=round(auxiliary_revenue, 2),
            total_cost=round(total_cost, 2),
            net_revenue=round(net_revenue, 2),
            profit_margin=round(profit_margin, 4)
        )
    
    def _calculate_statistics(self, results: List[RevenueComponent]) -> Dict[str, float]:
        """计算统计指标"""
        
        net_revenues = [r.net_revenue for r in results]
        profit_margins = [r.profit_margin for r in results]
        
        return {
            "mean_revenue": round(np.mean(net_revenues), 2),
            "median_revenue": round(np.median(net_revenues), 2),
            "std_revenue": round(np.std(net_revenues), 2),
            "min_revenue": round(np.min(net_revenues), 2),
            "max_revenue": round(np.max(net_revenues), 2),
            "mean_profit_margin": round(np.mean(profit_margins), 4),
            "revenue_volatility": round(np.std(net_revenues) / np.mean(net_revenues), 4) if np.mean(net_revenues) != 0 else 0
        }
    
    def _calculate_risk_metrics(self, results: List[RevenueComponent]) -> Dict[str, float]:
        """计算风险指标"""
        
        net_revenues = [r.net_revenue for r in results]
        
        # VaR计算
        var_95 = np.percentile(net_revenues, 5)  # 5%分位数
        var_99 = np.percentile(net_revenues, 1)  # 1%分位数
        
        # 期望损失
        tail_losses = [r for r in net_revenues if r <= var_95]
        expected_shortfall = np.mean(tail_losses) if tail_losses else var_95
        
        # 最大回撤
        cumulative_returns = np.cumsum(net_revenues)
        running_max = np.maximum.accumulate(cumulative_returns)
        drawdowns = (cumulative_returns - running_max) / running_max
        max_drawdown = np.min(drawdowns) if len(drawdowns) > 0 else 0
        
        return {
            "var_95": round(var_95, 2),
            "var_99": round(var_99, 2),
            "expected_shortfall": round(expected_shortfall, 2),
            "max_drawdown": round(abs(max_drawdown), 4),
            "downside_deviation": round(np.std([r for r in net_revenues if r < np.mean(net_revenues)]), 2)
        }
    
    def _calculate_confidence_intervals(self, results: List[RevenueComponent]) -> Dict[str, Tuple[float, float]]:
        """计算置信区间"""
        
        net_revenues = [r.net_revenue for r in results]
        profit_margins = [r.profit_margin for r in results]
        
        # 95%置信区间
        revenue_ci = (
            round(np.percentile(net_revenues, 2.5), 2),
            round(np.percentile(net_revenues, 97.5), 2)
        )
        
        margin_ci = (
            round(np.percentile(profit_margins, 2.5), 4),
            round(np.percentile(profit_margins, 97.5), 4)
        )
        
        return {
            "revenue_95_ci": revenue_ci,
            "profit_margin_95_ci": margin_ci
        }
    
    def _modify_scenario(self, base_scenario: RevenueScenario, factor: str, change: float) -> RevenueScenario:
        """修改场景参数"""
        
        modified_scenario = RevenueScenario(
            scenario_id=f"{base_scenario.scenario_id}_modified",
            name=f"{base_scenario.name} (修改{factor})",
            description=f"修改{factor}参数{change:+.1%}",
            probability=base_scenario.probability,
            price_multiplier=base_scenario.price_multiplier,
            volume_multiplier=base_scenario.volume_multiplier,
            cost_multiplier=base_scenario.cost_multiplier
        )
        
        if factor == "price":
            modified_scenario.price_multiplier *= (1 + change)
        elif factor == "volume":
            modified_scenario.volume_multiplier *= (1 + change)
        elif factor == "cost":
            modified_scenario.cost_multiplier *= (1 + change)
        elif factor == "volatility":
            # 波动率影响通过价格乘数体现
            modified_scenario.price_multiplier *= (1 + change * 0.5)
        
        return modified_scenario
