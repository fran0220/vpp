"""
浙江省电力交易辅助系统 - VaR风险计算引擎

实现多种VaR计算方法：
- 历史模拟法 (Historical Simulation)
- 蒙特卡洛模拟法 (Monte Carlo Simulation)
- 参数法 (Parametric Method)
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
from dataclasses import dataclass
from scipy import stats
from scipy.optimize import minimize
import logging

logger = logging.getLogger(__name__)


@dataclass
class VaRResult:
    """VaR计算结果"""
    confidence_level: float  # 置信度 (0.95, 0.99)
    var_value: float        # VaR值 (元)
    expected_shortfall: float  # 期望损失 (元)
    method: str             # 计算方法
    time_horizon: int       # 时间范围 (天)
    portfolio_value: float  # 组合价值 (元)
    calculation_date: datetime


@dataclass
class RiskFactor:
    """风险因子"""
    name: str
    current_value: float
    volatility: float
    correlation_matrix: Optional[np.ndarray] = None


@dataclass
class PortfolioPosition:
    """组合持仓"""
    unit_id: str
    quantity: float         # 持仓量 (MW)
    current_price: float    # 当前价格 (元/MWh)
    cost_basis: float       # 成本基础 (元/MWh)
    market_value: float     # 市场价值 (元)


class VaRCalculator:
    """VaR风险计算引擎"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        
        # 默认参数
        self.default_confidence_levels = [0.95, 0.99]
        self.default_time_horizon = 1  # 1天
        
        # 风险因子配置
        self.risk_factors = {
            "electricity_price": {
                "volatility": 0.15,
                "mean_reversion": 0.3,
                "long_term_mean": 520.0
            },
            "fuel_price": {
                "volatility": 0.20,
                "mean_reversion": 0.1,
                "long_term_mean": 650.0
            },
            "demand": {
                "volatility": 0.08,
                "mean_reversion": 0.5,
                "long_term_mean": 8500.0
            },
            "renewable_output": {
                "volatility": 0.25,
                "mean_reversion": 0.2,
                "long_term_mean": 2800.0
            }
        }
    
    def calculate_var(
        self,
        portfolio: List[PortfolioPosition],
        confidence_levels: List[float] = None,
        time_horizon: int = 1,
        method: str = "historical",
        historical_data: Optional[List[Dict]] = None,
        simulation_runs: int = 10000
    ) -> List[VaRResult]:
        """
        计算投资组合VaR
        
        Args:
            portfolio: 投资组合持仓
            confidence_levels: 置信度列表
            time_horizon: 时间范围 (天)
            method: 计算方法 ("historical", "monte_carlo", "parametric")
            historical_data: 历史数据
            simulation_runs: 蒙特卡洛模拟次数
            
        Returns:
            List[VaRResult]: VaR计算结果列表
        """
        try:
            if confidence_levels is None:
                confidence_levels = self.default_confidence_levels
            
            # 计算组合总价值
            portfolio_value = sum(pos.market_value for pos in portfolio)
            
            if method == "historical":
                return self._historical_simulation_var(
                    portfolio, confidence_levels, time_horizon, historical_data
                )
            elif method == "monte_carlo":
                return self._monte_carlo_var(
                    portfolio, confidence_levels, time_horizon, simulation_runs
                )
            elif method == "parametric":
                return self._parametric_var(
                    portfolio, confidence_levels, time_horizon
                )
            else:
                raise ValueError(f"不支持的VaR计算方法: {method}")
                
        except Exception as e:
            self.logger.error(f"VaR计算失败: {str(e)}")
            raise
    
    def _historical_simulation_var(
        self,
        portfolio: List[PortfolioPosition],
        confidence_levels: List[float],
        time_horizon: int,
        historical_data: Optional[List[Dict]]
    ) -> List[VaRResult]:
        """历史模拟法计算VaR"""
        
        # 生成或使用历史价格数据
        if historical_data is None:
            historical_data = self._generate_historical_data(252)  # 1年数据
        
        # 计算历史收益率
        price_series = [data.get("price", 520) for data in historical_data]
        returns = np.diff(price_series) / price_series[:-1]
        
        # 调整时间范围
        if time_horizon > 1:
            returns = returns * np.sqrt(time_horizon)
        
        # 计算组合价值变化
        portfolio_value = sum(pos.market_value for pos in portfolio)
        portfolio_returns = returns  # 简化：假设组合与市场价格完全相关
        
        portfolio_pnl = portfolio_value * portfolio_returns
        
        # 计算VaR
        results = []
        for confidence_level in confidence_levels:
            percentile = (1 - confidence_level) * 100
            var_value = -np.percentile(portfolio_pnl, percentile)
            
            # 计算期望损失 (Expected Shortfall)
            tail_losses = portfolio_pnl[portfolio_pnl <= -var_value]
            expected_shortfall = -np.mean(tail_losses) if len(tail_losses) > 0 else var_value
            
            result = VaRResult(
                confidence_level=confidence_level,
                var_value=round(var_value, 2),
                expected_shortfall=round(expected_shortfall, 2),
                method="historical_simulation",
                time_horizon=time_horizon,
                portfolio_value=portfolio_value,
                calculation_date=datetime.now()
            )
            results.append(result)
        
        return results
    
    def _monte_carlo_var(
        self,
        portfolio: List[PortfolioPosition],
        confidence_levels: List[float],
        time_horizon: int,
        simulation_runs: int
    ) -> List[VaRResult]:
        """蒙特卡洛模拟法计算VaR"""
        
        portfolio_value = sum(pos.market_value for pos in portfolio)
        
        # 模拟价格路径
        simulated_returns = []
        
        for _ in range(simulation_runs):
            # 生成随机收益率
            # 使用正态分布 + 跳跃扩散模型
            normal_return = np.random.normal(0, 0.15 / np.sqrt(252))  # 日收益率
            
            # 添加跳跃风险
            if np.random.random() < 0.02:  # 2%概率发生跳跃
                jump_size = np.random.normal(-0.05, 0.03)  # 负跳跃
                normal_return += jump_size
            
            # 调整时间范围
            if time_horizon > 1:
                normal_return *= np.sqrt(time_horizon)
            
            simulated_returns.append(normal_return)
        
        # 计算组合损益
        simulated_pnl = portfolio_value * np.array(simulated_returns)
        
        # 计算VaR
        results = []
        for confidence_level in confidence_levels:
            percentile = (1 - confidence_level) * 100
            var_value = -np.percentile(simulated_pnl, percentile)
            
            # 计算期望损失
            tail_losses = simulated_pnl[simulated_pnl <= -var_value]
            expected_shortfall = -np.mean(tail_losses) if len(tail_losses) > 0 else var_value
            
            result = VaRResult(
                confidence_level=confidence_level,
                var_value=round(var_value, 2),
                expected_shortfall=round(expected_shortfall, 2),
                method="monte_carlo",
                time_horizon=time_horizon,
                portfolio_value=portfolio_value,
                calculation_date=datetime.now()
            )
            results.append(result)
        
        return results
    
    def _parametric_var(
        self,
        portfolio: List[PortfolioPosition],
        confidence_levels: List[float],
        time_horizon: int
    ) -> List[VaRResult]:
        """参数法计算VaR（假设正态分布）"""
        
        portfolio_value = sum(pos.market_value for pos in portfolio)
        
        # 估计组合收益率的均值和标准差
        expected_return = 0.0  # 假设期望收益为0
        portfolio_volatility = 0.15  # 年化波动率
        
        # 调整到指定时间范围
        daily_volatility = portfolio_volatility / np.sqrt(252)
        period_volatility = daily_volatility * np.sqrt(time_horizon)
        
        # 计算VaR
        results = []
        for confidence_level in confidence_levels:
            # 正态分布分位数
            z_score = stats.norm.ppf(1 - confidence_level)
            
            # VaR计算
            var_value = portfolio_value * (-expected_return + z_score * period_volatility)
            
            # 期望损失（正态分布下的解析解）
            expected_shortfall = portfolio_value * period_volatility * stats.norm.pdf(z_score) / (1 - confidence_level)
            
            result = VaRResult(
                confidence_level=confidence_level,
                var_value=round(var_value, 2),
                expected_shortfall=round(expected_shortfall, 2),
                method="parametric",
                time_horizon=time_horizon,
                portfolio_value=portfolio_value,
                calculation_date=datetime.now()
            )
            results.append(result)
        
        return results
    
    def calculate_component_var(
        self,
        portfolio: List[PortfolioPosition],
        confidence_level: float = 0.95,
        method: str = "monte_carlo"
    ) -> Dict[str, float]:
        """
        计算成分VaR（Component VaR）
        
        分析每个持仓对总VaR的贡献
        """
        try:
            # 计算总VaR
            total_var_results = self.calculate_var(
                portfolio, [confidence_level], method=method
            )
            total_var = total_var_results[0].var_value
            
            # 计算每个持仓的边际VaR
            component_vars = {}
            
            for i, position in enumerate(portfolio):
                # 创建不包含当前持仓的组合
                reduced_portfolio = [pos for j, pos in enumerate(portfolio) if j != i]
                
                if reduced_portfolio:
                    reduced_var_results = self.calculate_var(
                        reduced_portfolio, [confidence_level], method=method
                    )
                    reduced_var = reduced_var_results[0].var_value
                    
                    # 边际VaR = 总VaR - 减少持仓后的VaR
                    marginal_var = total_var - reduced_var
                else:
                    marginal_var = total_var
                
                component_vars[position.unit_id] = {
                    "marginal_var": round(marginal_var, 2),
                    "contribution_percentage": round(marginal_var / total_var * 100, 2) if total_var > 0 else 0,
                    "position_value": position.market_value
                }
            
            return component_vars
            
        except Exception as e:
            self.logger.error(f"成分VaR计算失败: {str(e)}")
            raise
    
    def stress_test(
        self,
        portfolio: List[PortfolioPosition],
        stress_scenarios: List[Dict[str, float]]
    ) -> List[Dict[str, Any]]:
        """
        压力测试
        
        Args:
            portfolio: 投资组合
            stress_scenarios: 压力情景列表
            
        Returns:
            压力测试结果
        """
        try:
            results = []
            
            for i, scenario in enumerate(stress_scenarios):
                scenario_name = scenario.get("name", f"情景{i+1}")
                price_shock = scenario.get("price_shock", 0)  # 价格冲击 (%)
                volume_shock = scenario.get("volume_shock", 0)  # 量冲击 (%)
                
                # 计算情景下的损益
                scenario_pnl = 0
                position_details = []
                
                for position in portfolio:
                    # 价格冲击影响
                    shocked_price = position.current_price * (1 + price_shock)
                    
                    # 量冲击影响
                    shocked_quantity = position.quantity * (1 + volume_shock)
                    
                    # 计算损益
                    position_pnl = shocked_quantity * (shocked_price - position.cost_basis)
                    original_pnl = position.quantity * (position.current_price - position.cost_basis)
                    
                    pnl_change = position_pnl - original_pnl
                    scenario_pnl += pnl_change
                    
                    position_details.append({
                        "unit_id": position.unit_id,
                        "original_value": position.market_value,
                        "shocked_value": shocked_quantity * shocked_price,
                        "pnl_change": round(pnl_change, 2)
                    })
                
                results.append({
                    "scenario_name": scenario_name,
                    "total_pnl_change": round(scenario_pnl, 2),
                    "position_details": position_details,
                    "scenario_parameters": scenario
                })
            
            return results
            
        except Exception as e:
            self.logger.error(f"压力测试失败: {str(e)}")
            raise
    
    def _generate_historical_data(self, days: int) -> List[Dict]:
        """生成模拟历史数据"""
        
        historical_data = []
        base_price = 520.0
        
        for i in range(days):
            # 生成价格序列（几何布朗运动）
            daily_return = np.random.normal(0, 0.15 / np.sqrt(252))
            base_price *= (1 + daily_return)
            
            date = datetime.now() - timedelta(days=days-i)
            
            historical_data.append({
                "date": date.isoformat(),
                "price": round(base_price, 2),
                "volume": round(8500 + np.random.normal(0, 500), 1),
                "volatility": round(abs(daily_return), 4)
            })
        
        return historical_data
    
    def get_risk_metrics_summary(
        self,
        var_results: List[VaRResult],
        portfolio_value: float
    ) -> Dict[str, Any]:
        """获取风险指标汇总"""
        
        if not var_results:
            return {}
        
        # 计算风险指标
        var_95 = next((r.var_value for r in var_results if r.confidence_level == 0.95), 0)
        var_99 = next((r.var_value for r in var_results if r.confidence_level == 0.99), 0)
        
        # 风险比率
        var_ratio_95 = (var_95 / portfolio_value * 100) if portfolio_value > 0 else 0
        var_ratio_99 = (var_99 / portfolio_value * 100) if portfolio_value > 0 else 0
        
        # 风险等级评估
        if var_ratio_95 < 2:
            risk_level = "低"
        elif var_ratio_95 < 5:
            risk_level = "中"
        else:
            risk_level = "高"
        
        summary = {
            "var_95": round(var_95, 2),
            "var_99": round(var_99, 2),
            "var_ratio_95": round(var_ratio_95, 2),
            "var_ratio_99": round(var_ratio_99, 2),
            "risk_level": risk_level,
            "portfolio_value": portfolio_value,
            "calculation_method": var_results[0].method,
            "calculation_date": var_results[0].calculation_date.isoformat()
        }
        
        return summary
