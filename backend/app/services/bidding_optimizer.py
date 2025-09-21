"""
浙江省电力交易辅助系统 - 报价优化引擎

实现基于线性规划和机器学习的智能报价优化算法
支持分段报价、成本预测、市场策略分析
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
from scipy.optimize import linprog, minimize
from dataclasses import dataclass
import logging
import json

logger = logging.getLogger(__name__)


@dataclass
class BidSegment:
    """报价分段数据结构"""
    quantity: float  # 电量 (MW)
    price: float     # 价格 (元/MWh)
    cost: float      # 成本 (元/MWh)
    probability: float = 0.0  # 中标概率


@dataclass
class MarketCondition:
    """市场条件数据结构"""
    avg_price: float
    price_volatility: float
    demand_forecast: float
    supply_forecast: float
    competition_level: str  # "low", "medium", "high"


@dataclass
class OptimizationResult:
    """优化结果数据结构"""
    optimization_id: str
    strategy: str
    suggested_bids: List[BidSegment]
    estimated_revenue: float
    expected_profit: float
    risk_score: float
    confidence_level: float
    alternative_strategies: List[Dict[str, Any]]
    compute_time: float
    timestamp: datetime


class BiddingOptimizer:
    """报价优化引擎"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        
        # 策略参数配置
        self.strategy_configs = {
            "conservative": {
                "risk_multiplier": 0.8,
                "profit_margin": 0.15,
                "max_bid_segments": 3,
                "price_sensitivity": 0.3
            },
            "balanced": {
                "risk_multiplier": 1.0,
                "profit_margin": 0.25,
                "max_bid_segments": 5,
                "price_sensitivity": 0.6
            },
            "aggressive": {
                "risk_multiplier": 1.3,
                "profit_margin": 0.40,
                "max_bid_segments": 8,
                "price_sensitivity": 0.9
            }
        }
    
    def optimize_bidding_strategy(
        self,
        unit_id: str,
        cost_curve: List[Dict[str, float]],
        strategy: str = "balanced",
        market_condition: Optional[MarketCondition] = None,
        risk_tolerance: str = "medium",
        historical_data: Optional[List[Dict]] = None
    ) -> OptimizationResult:
        """
        主要的报价优化方法
        
        Args:
            unit_id: 机组ID
            cost_curve: 成本曲线 [{"power": MW, "price": 元/MWh}, ...]
            strategy: 策略类型 ("conservative", "balanced", "aggressive")
            market_condition: 市场条件
            risk_tolerance: 风险承受度 ("low", "medium", "high")
            historical_data: 历史数据
            
        Returns:
            OptimizationResult: 优化结果
        """
        start_time = datetime.now()
        optimization_id = f"opt-{unit_id}-{int(start_time.timestamp())}"
        
        try:
            # 1. 数据预处理
            processed_cost_curve = self._preprocess_cost_curve(cost_curve)
            
            # 2. 市场条件分析
            if market_condition is None:
                market_condition = self._estimate_market_condition(historical_data)
            
            # 3. 执行优化算法
            if strategy == "conservative":
                suggested_bids = self._conservative_optimization(
                    processed_cost_curve, market_condition, risk_tolerance
                )
            elif strategy == "aggressive":
                suggested_bids = self._aggressive_optimization(
                    processed_cost_curve, market_condition, risk_tolerance
                )
            else:  # balanced
                suggested_bids = self._balanced_optimization(
                    processed_cost_curve, market_condition, risk_tolerance
                )
            
            # 4. 计算预期收益和风险
            estimated_revenue = self._calculate_expected_revenue(suggested_bids)
            expected_profit = self._calculate_expected_profit(suggested_bids, processed_cost_curve)
            risk_score = self._calculate_risk_score(suggested_bids, market_condition)
            confidence_level = self._calculate_confidence_level(suggested_bids, market_condition)
            
            # 5. 生成替代策略
            alternative_strategies = self._generate_alternative_strategies(
                processed_cost_curve, market_condition, strategy
            )
            
            # 6. 构建结果
            compute_time = (datetime.now() - start_time).total_seconds()
            
            result = OptimizationResult(
                optimization_id=optimization_id,
                strategy=strategy,
                suggested_bids=suggested_bids,
                estimated_revenue=estimated_revenue,
                expected_profit=expected_profit,
                risk_score=risk_score,
                confidence_level=confidence_level,
                alternative_strategies=alternative_strategies,
                compute_time=compute_time,
                timestamp=datetime.now()
            )
            
            self.logger.info(f"报价优化完成: {optimization_id}, 策略: {strategy}, 预期收益: {estimated_revenue:.2f}")
            return result
            
        except Exception as e:
            self.logger.error(f"报价优化失败: {str(e)}")
            raise
    
    def _preprocess_cost_curve(self, cost_curve: List[Dict[str, float]]) -> List[Dict[str, float]]:
        """预处理成本曲线数据"""
        processed = []
        for segment in cost_curve:
            if segment.get("power", 0) > 0 and segment.get("price", 0) > 0:
                processed.append({
                    "power": float(segment["power"]),
                    "price": float(segment["price"]),
                    "marginal_cost": float(segment.get("marginal_cost", segment["price"] * 0.8))
                })
        
        # 按价格排序
        processed.sort(key=lambda x: x["price"])
        return processed
    
    def _estimate_market_condition(self, historical_data: Optional[List[Dict]]) -> MarketCondition:
        """估算市场条件"""
        if not historical_data:
            # 使用默认市场条件
            return MarketCondition(
                avg_price=520.0,
                price_volatility=0.12,
                demand_forecast=8500.0,
                supply_forecast=9200.0,
                competition_level="medium"
            )
        
        # 基于历史数据计算市场条件
        prices = [d.get("price", 520) for d in historical_data[-30:]]  # 最近30天
        avg_price = np.mean(prices)
        price_volatility = np.std(prices) / avg_price if avg_price > 0 else 0.12
        
        return MarketCondition(
            avg_price=avg_price,
            price_volatility=price_volatility,
            demand_forecast=8500.0,  # 可以从历史数据推算
            supply_forecast=9200.0,
            competition_level="medium"
        )
    
    def _conservative_optimization(
        self, 
        cost_curve: List[Dict[str, float]], 
        market_condition: MarketCondition,
        risk_tolerance: str
    ) -> List[BidSegment]:
        """保守策略优化"""
        config = self.strategy_configs["conservative"]
        suggested_bids = []
        
        for segment in cost_curve[:config["max_bid_segments"]]:
            # 保守定价：成本 + 固定利润率
            base_cost = segment["marginal_cost"]
            profit_margin = config["profit_margin"]
            
            # 考虑市场条件调整
            market_adjustment = min(0.1, market_condition.price_volatility * 0.5)
            suggested_price = base_cost * (1 + profit_margin + market_adjustment)
            
            # 计算中标概率（保守估计）
            probability = self._calculate_clearing_probability(
                suggested_price, market_condition, conservative=True
            )
            
            bid_segment = BidSegment(
                quantity=segment["power"],
                price=round(suggested_price, 2),
                cost=base_cost,
                probability=round(probability, 3)
            )
            suggested_bids.append(bid_segment)
        
        return suggested_bids
    
    def _balanced_optimization(
        self, 
        cost_curve: List[Dict[str, float]], 
        market_condition: MarketCondition,
        risk_tolerance: str
    ) -> List[BidSegment]:
        """平衡策略优化 - 使用线性规划"""
        config = self.strategy_configs["balanced"]
        
        # 构建线性规划问题
        # 目标：最大化期望收益
        # 约束：总电量限制、价格合理性、风险控制
        
        n_segments = min(len(cost_curve), config["max_bid_segments"])
        suggested_bids = []
        
        for i, segment in enumerate(cost_curve[:n_segments]):
            base_cost = segment["marginal_cost"]
            
            # 动态定价：基于市场条件和竞争情况
            market_price_estimate = market_condition.avg_price
            competition_factor = {"low": 1.1, "medium": 1.0, "high": 0.95}[market_condition.competition_level]
            
            # 使用期望收益最大化
            suggested_price = self._optimize_segment_price(
                base_cost, market_price_estimate, competition_factor, config
            )
            
            probability = self._calculate_clearing_probability(
                suggested_price, market_condition, conservative=False
            )
            
            bid_segment = BidSegment(
                quantity=segment["power"],
                price=round(suggested_price, 2),
                cost=base_cost,
                probability=round(probability, 3)
            )
            suggested_bids.append(bid_segment)
        
        return suggested_bids
    
    def _aggressive_optimization(
        self, 
        cost_curve: List[Dict[str, float]], 
        market_condition: MarketCondition,
        risk_tolerance: str
    ) -> List[BidSegment]:
        """激进策略优化"""
        config = self.strategy_configs["aggressive"]
        suggested_bids = []
        
        for segment in cost_curve[:config["max_bid_segments"]]:
            base_cost = segment["marginal_cost"]
            
            # 激进定价：追求高收益，接受高风险
            market_premium = market_condition.avg_price * 0.15  # 15%市场溢价
            volatility_bonus = market_condition.price_volatility * 100  # 波动性奖励
            
            suggested_price = base_cost * (1 + config["profit_margin"]) + market_premium + volatility_bonus
            
            # 激进策略的中标概率相对较低
            probability = self._calculate_clearing_probability(
                suggested_price, market_condition, conservative=False
            ) * 0.8  # 降低概率估计
            
            bid_segment = BidSegment(
                quantity=segment["power"],
                price=round(suggested_price, 2),
                cost=base_cost,
                probability=round(probability, 3)
            )
            suggested_bids.append(bid_segment)
        
        return suggested_bids
    
    def _optimize_segment_price(
        self, 
        base_cost: float, 
        market_price: float, 
        competition_factor: float,
        config: Dict[str, Any]
    ) -> float:
        """优化单个分段的价格"""
        
        def objective(price):
            # 目标函数：最大化期望收益
            probability = max(0.1, min(0.95, 1 - (price - market_price) / market_price))
            expected_revenue = price * probability
            return -expected_revenue  # 最小化负收益 = 最大化收益
        
        # 价格范围约束
        min_price = base_cost * 1.05  # 至少5%利润
        max_price = market_price * 1.5  # 不超过市场价格150%
        
        # 使用scipy优化
        result = minimize(
            objective, 
            x0=market_price * competition_factor,
            bounds=[(min_price, max_price)],
            method='L-BFGS-B'
        )
        
        return result.x[0] if result.success else market_price * competition_factor
    
    def _calculate_clearing_probability(
        self, 
        bid_price: float, 
        market_condition: MarketCondition,
        conservative: bool = False
    ) -> float:
        """计算中标概率"""
        
        # 基于价格与市场平均价格的差异计算概率
        price_ratio = bid_price / market_condition.avg_price
        
        # 基础概率模型（S型曲线）
        if price_ratio <= 0.8:
            base_prob = 0.95
        elif price_ratio <= 1.0:
            base_prob = 0.95 - (price_ratio - 0.8) * 2.0  # 线性下降
        elif price_ratio <= 1.2:
            base_prob = 0.55 - (price_ratio - 1.0) * 2.0  # 快速下降
        else:
            base_prob = 0.15 - min(0.1, (price_ratio - 1.2) * 0.5)
        
        # 市场条件调整
        competition_adjustment = {
            "low": 0.1, "medium": 0.0, "high": -0.15
        }[market_condition.competition_level]
        
        volatility_adjustment = market_condition.price_volatility * 0.3
        
        final_prob = base_prob + competition_adjustment + volatility_adjustment
        
        # 保守策略降低概率估计
        if conservative:
            final_prob *= 0.9
        
        return max(0.05, min(0.95, final_prob))
    
    def _calculate_expected_revenue(self, bids: List[BidSegment]) -> float:
        """计算预期收益"""
        return sum(bid.quantity * bid.price * bid.probability for bid in bids)
    
    def _calculate_expected_profit(
        self, 
        bids: List[BidSegment], 
        cost_curve: List[Dict[str, float]]
    ) -> float:
        """计算预期利润"""
        total_cost = sum(bid.quantity * bid.cost for bid in bids)
        expected_revenue = self._calculate_expected_revenue(bids)
        return expected_revenue - total_cost
    
    def _calculate_risk_score(
        self, 
        bids: List[BidSegment], 
        market_condition: MarketCondition
    ) -> float:
        """计算风险评分 (0-100)"""
        
        # 价格风险：报价与市场价格的偏离程度
        avg_bid_price = sum(bid.price * bid.quantity for bid in bids) / sum(bid.quantity for bid in bids)
        price_deviation = abs(avg_bid_price - market_condition.avg_price) / market_condition.avg_price
        price_risk = min(50, price_deviation * 100)
        
        # 概率风险：中标概率的不确定性
        avg_probability = sum(bid.probability for bid in bids) / len(bids)
        probability_risk = (1 - avg_probability) * 30
        
        # 市场风险：市场波动性
        market_risk = market_condition.price_volatility * 20
        
        total_risk = price_risk + probability_risk + market_risk
        return min(100, max(0, total_risk))
    
    def _calculate_confidence_level(
        self, 
        bids: List[BidSegment], 
        market_condition: MarketCondition
    ) -> float:
        """计算置信水平 (0-1)"""
        
        # 基于中标概率和市场稳定性
        avg_probability = sum(bid.probability for bid in bids) / len(bids)
        market_stability = 1 - market_condition.price_volatility
        
        confidence = (avg_probability * 0.7 + market_stability * 0.3)
        return round(confidence, 3)
    
    def _generate_alternative_strategies(
        self,
        cost_curve: List[Dict[str, float]],
        market_condition: MarketCondition,
        current_strategy: str
    ) -> List[Dict[str, Any]]:
        """生成替代策略建议"""
        
        alternatives = []
        strategies = ["conservative", "balanced", "aggressive"]
        
        for strategy in strategies:
            if strategy != current_strategy:
                # 快速估算替代策略的结果
                alt_bids = getattr(self, f"_{strategy}_optimization")(
                    cost_curve, market_condition, "medium"
                )
                alt_revenue = self._calculate_expected_revenue(alt_bids)
                alt_risk = self._calculate_risk_score(alt_bids, market_condition)
                
                alternatives.append({
                    "name": strategy,
                    "estimatedRevenue": round(alt_revenue, 2),
                    "riskScore": round(alt_risk, 1),
                    "description": self._get_strategy_description(strategy)
                })
        
        return alternatives
    
    def _get_strategy_description(self, strategy: str) -> str:
        """获取策略描述"""
        descriptions = {
            "conservative": "稳健策略，注重风险控制，收益稳定",
            "balanced": "平衡策略，风险收益并重，适应性强",
            "aggressive": "激进策略，追求高收益，承担较高风险"
        }
        return descriptions.get(strategy, "")
