"""
VaR (Value at Risk) 计算引擎
支持历史模拟法、蒙特卡洛法、参数法三种VaR计算方法
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Optional, Tuple
from datetime import datetime, timedelta
import logging
from scipy import stats
from dataclasses import dataclass

logger = logging.getLogger(__name__)

@dataclass
class PortfolioPosition:
    """投资组合持仓"""
    unit_id: str
    quantity: float  # 持仓数量 (MW)
    current_price: float  # 当前价格 (元/MWh)
    cost_basis: float  # 成本基础 (元/MWh)
    position_value: float = None  # 持仓价值
    
    def __post_init__(self):
        if self.position_value is None:
            self.position_value = self.quantity * self.current_price

@dataclass
class VaRResult:
    """VaR计算结果"""
    confidence_level: float
    var_value: float  # VaR值 (元)
    var_percentage: float  # VaR百分比
    expected_shortfall: float  # 期望损失 (CVaR)
    portfolio_value: float  # 投资组合总价值
    calculation_method: str
    calculation_time: datetime
    risk_factors: Dict[str, float] = None

class VaRCalculator:
    """VaR计算器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
    
    def calculate_portfolio_var(
        self,
        positions: List[PortfolioPosition],
        confidence_levels: List[float] = [0.95, 0.99],
        method: str = "historical",
        time_horizon_days: int = 1,
        simulation_runs: int = 10000
    ) -> List[VaRResult]:
        """
        计算投资组合VaR
        
        Args:
            positions: 投资组合持仓列表
            confidence_levels: 置信度列表
            method: 计算方法 ('historical', 'monte_carlo', 'parametric')
            time_horizon_days: 时间范围 (天)
            simulation_runs: 蒙特卡洛模拟次数
        
        Returns:
            VaR计算结果列表
        """
        try:
            # 计算投资组合总价值
            portfolio_value = sum(pos.position_value for pos in positions)
            
            # 生成历史价格数据 (模拟)
            price_data = self._generate_historical_prices(positions, days=252)
            
            # 计算收益率
            returns = self._calculate_returns(price_data, positions)
            
            results = []
            for confidence_level in confidence_levels:
                if method == "historical":
                    var_result = self._historical_var(
                        returns, confidence_level, portfolio_value, time_horizon_days
                    )
                elif method == "monte_carlo":
                    var_result = self._monte_carlo_var(
                        returns, confidence_level, portfolio_value, 
                        time_horizon_days, simulation_runs
                    )
                elif method == "parametric":
                    var_result = self._parametric_var(
                        returns, confidence_level, portfolio_value, time_horizon_days
                    )
                else:
                    raise ValueError(f"不支持的计算方法: {method}")
                
                var_result.calculation_method = method
                var_result.calculation_time = datetime.now()
                results.append(var_result)
            
            return results
            
        except Exception as e:
            self.logger.error(f"VaR计算失败: {str(e)}")
            raise
    
    def _generate_historical_prices(
        self, 
        positions: List[PortfolioPosition], 
        days: int = 252
    ) -> pd.DataFrame:
        """生成历史价格数据 (模拟)"""
        np.random.seed(42)  # 确保结果可重现
        
        dates = pd.date_range(
            start=datetime.now() - timedelta(days=days),
            end=datetime.now(),
            freq='D'
        )
        
        price_data = {}
        for pos in positions:
            # 模拟价格波动 (几何布朗运动)
            returns = np.random.normal(0.001, 0.02, len(dates))  # 日收益率
            prices = [pos.current_price]
            
            for ret in returns[1:]:
                prices.append(prices[-1] * (1 + ret))
            
            price_data[pos.unit_id] = prices
        
        return pd.DataFrame(price_data, index=dates)
    
    def _calculate_returns(
        self, 
        price_data: pd.DataFrame, 
        positions: List[PortfolioPosition]
    ) -> np.ndarray:
        """计算投资组合收益率"""
        # 计算价格变化率
        price_returns = price_data.pct_change().dropna()
        
        # 计算权重
        total_value = sum(pos.position_value for pos in positions)
        weights = {}
        for pos in positions:
            weights[pos.unit_id] = pos.position_value / total_value
        
        # 计算加权投资组合收益率
        portfolio_returns = []
        for _, row in price_returns.iterrows():
            portfolio_return = sum(
                weights[unit_id] * row[unit_id] 
                for unit_id in weights.keys()
            )
            portfolio_returns.append(portfolio_return)
        
        return np.array(portfolio_returns)
    
    def _historical_var(
        self, 
        returns: np.ndarray, 
        confidence_level: float,
        portfolio_value: float,
        time_horizon_days: int
    ) -> VaRResult:
        """历史模拟法VaR"""
        # 调整时间范围
        adjusted_returns = returns * np.sqrt(time_horizon_days)
        
        # 计算VaR
        var_percentile = (1 - confidence_level) * 100
        var_return = np.percentile(adjusted_returns, var_percentile)
        var_value = abs(var_return * portfolio_value)
        var_percentage = abs(var_return) * 100
        
        # 计算期望损失 (CVaR)
        tail_returns = adjusted_returns[adjusted_returns <= var_return]
        expected_shortfall = abs(np.mean(tail_returns) * portfolio_value) if len(tail_returns) > 0 else var_value
        
        return VaRResult(
            confidence_level=confidence_level,
            var_value=var_value,
            var_percentage=var_percentage,
            expected_shortfall=expected_shortfall,
            portfolio_value=portfolio_value
        )
    
    def _monte_carlo_var(
        self, 
        returns: np.ndarray, 
        confidence_level: float,
        portfolio_value: float,
        time_horizon_days: int,
        simulation_runs: int
    ) -> VaRResult:
        """蒙特卡洛模拟法VaR"""
        # 估计收益率分布参数
        mean_return = np.mean(returns)
        std_return = np.std(returns)
        
        # 蒙特卡洛模拟
        np.random.seed(42)
        simulated_returns = np.random.normal(
            mean_return * time_horizon_days,
            std_return * np.sqrt(time_horizon_days),
            simulation_runs
        )
        
        # 计算VaR
        var_percentile = (1 - confidence_level) * 100
        var_return = np.percentile(simulated_returns, var_percentile)
        var_value = abs(var_return * portfolio_value)
        var_percentage = abs(var_return) * 100
        
        # 计算期望损失
        tail_returns = simulated_returns[simulated_returns <= var_return]
        expected_shortfall = abs(np.mean(tail_returns) * portfolio_value)
        
        return VaRResult(
            confidence_level=confidence_level,
            var_value=var_value,
            var_percentage=var_percentage,
            expected_shortfall=expected_shortfall,
            portfolio_value=portfolio_value
        )
    
    def _parametric_var(
        self, 
        returns: np.ndarray, 
        confidence_level: float,
        portfolio_value: float,
        time_horizon_days: int
    ) -> VaRResult:
        """参数法VaR (假设正态分布)"""
        # 计算收益率统计量
        mean_return = np.mean(returns)
        std_return = np.std(returns)
        
        # 调整时间范围
        adjusted_mean = mean_return * time_horizon_days
        adjusted_std = std_return * np.sqrt(time_horizon_days)
        
        # 计算VaR (正态分布假设)
        z_score = stats.norm.ppf(1 - confidence_level)
        var_return = adjusted_mean + z_score * adjusted_std
        var_value = abs(var_return * portfolio_value)
        var_percentage = abs(var_return) * 100
        
        # 计算期望损失
        expected_shortfall_return = adjusted_mean - adjusted_std * stats.norm.pdf(z_score) / (1 - confidence_level)
        expected_shortfall = abs(expected_shortfall_return * portfolio_value)
        
        return VaRResult(
            confidence_level=confidence_level,
            var_value=var_value,
            var_percentage=var_percentage,
            expected_shortfall=expected_shortfall,
            portfolio_value=portfolio_value
        )
    
    def calculate_component_var(
        self, 
        positions: List[PortfolioPosition],
        confidence_level: float = 0.95
    ) -> Dict[str, float]:
        """计算成分VaR (各持仓对总VaR的贡献)"""
        try:
            # 计算总VaR
            total_var = self.calculate_portfolio_var(
                positions, [confidence_level], method="historical"
            )[0]
            
            component_vars = {}
            total_value = sum(pos.position_value for pos in positions)
            
            for pos in positions:
                # 计算该持仓的边际VaR贡献
                weight = pos.position_value / total_value
                # 简化计算：假设成分VaR与权重成正比
                component_vars[pos.unit_id] = total_var.var_value * weight
            
            return component_vars
            
        except Exception as e:
            self.logger.error(f"成分VaR计算失败: {str(e)}")
            raise
