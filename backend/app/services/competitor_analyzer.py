"""
浙江省电力交易辅助系统 - 竞争对手分析引擎

实现市场竞争力分析、中标率计算、策略识别等功能
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
from dataclasses import dataclass
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
import logging

logger = logging.getLogger(__name__)


@dataclass
class CompetitorProfile:
    """竞争对手画像"""
    competitor_id: str
    name: str
    market_share: float
    avg_bid_price: float
    success_rate: float
    total_capacity: float
    active_units: int
    strategy_type: str
    risk_preference: str


@dataclass
class MarketAnalysis:
    """市场分析结果"""
    analysis_id: str
    analysis_date: datetime
    market_concentration: Dict[str, float]
    price_analysis: Dict[str, float]
    competition_level: str
    market_trends: List[Dict[str, Any]]
    competitor_profiles: List[CompetitorProfile]
    recommendations: List[str]


@dataclass
class BiddingPattern:
    """报价模式"""
    pattern_id: str
    competitor_id: str
    avg_segments: int
    price_strategy: str  # "aggressive", "conservative", "adaptive"
    volume_strategy: str  # "full_capacity", "partial", "flexible"
    time_pattern: str    # "peak_focused", "base_load", "balanced"
    success_rate: float


class CompetitorAnalyzer:
    """竞争对手分析引擎"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        
        # 市场参数配置
        self.market_config = {
            "total_market_capacity": 12000,  # MW
            "avg_market_price": 520,         # 元/MWh
            "price_volatility": 0.15,
            "participant_count": 25
        }
        
        # 竞争策略分类
        self.strategy_types = {
            "price_taker": "价格接受者",
            "price_maker": "价格制定者", 
            "follower": "跟随者",
            "aggressive": "激进者",
            "conservative": "保守者"
        }
    
    def analyze_market_competition(
        self,
        historical_data: Optional[List[Dict]] = None,
        analysis_period_days: int = 30
    ) -> MarketAnalysis:
        """
        分析市场竞争状况
        
        Args:
            historical_data: 历史交易数据
            analysis_period_days: 分析周期天数
            
        Returns:
            MarketAnalysis: 市场分析结果
        """
        try:
            analysis_id = f"market-analysis-{int(datetime.now().timestamp())}"
            
            # 1. 生成或处理历史数据
            if historical_data is None:
                historical_data = self._generate_market_data(analysis_period_days)
            
            # 2. 分析市场集中度
            market_concentration = self._analyze_market_concentration(historical_data)
            
            # 3. 价格分析
            price_analysis = self._analyze_price_patterns(historical_data)
            
            # 4. 竞争水平评估
            competition_level = self._assess_competition_level(market_concentration, price_analysis)
            
            # 5. 市场趋势分析
            market_trends = self._analyze_market_trends(historical_data)
            
            # 6. 竞争对手画像
            competitor_profiles = self._build_competitor_profiles(historical_data)
            
            # 7. 生成建议
            recommendations = self._generate_recommendations(
                market_concentration, price_analysis, competition_level, competitor_profiles
            )
            
            analysis = MarketAnalysis(
                analysis_id=analysis_id,
                analysis_date=datetime.now(),
                market_concentration=market_concentration,
                price_analysis=price_analysis,
                competition_level=competition_level,
                market_trends=market_trends,
                competitor_profiles=competitor_profiles,
                recommendations=recommendations
            )
            
            self.logger.info(f"市场竞争分析完成: {analysis_id}")
            return analysis
            
        except Exception as e:
            self.logger.error(f"市场竞争分析失败: {str(e)}")
            raise
    
    def calculate_win_rates(
        self,
        unit_id: str,
        historical_bids: List[Dict[str, Any]],
        competitor_bids: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """
        计算中标率分析
        
        Args:
            unit_id: 机组ID
            historical_bids: 历史报价数据
            competitor_bids: 竞争对手报价数据
            
        Returns:
            中标率分析结果
        """
        try:
            if not historical_bids:
                historical_bids = self._generate_historical_bids(unit_id, 100)
            
            # 计算总体中标率
            total_bids = len(historical_bids)
            successful_bids = len([bid for bid in historical_bids if bid.get("status") == "cleared"])
            overall_win_rate = successful_bids / total_bids if total_bids > 0 else 0
            
            # 按价格区间分析中标率
            price_ranges = self._analyze_win_rate_by_price(historical_bids)
            
            # 按时段分析中标率
            time_patterns = self._analyze_win_rate_by_time(historical_bids)
            
            # 按策略分析中标率
            strategy_performance = self._analyze_win_rate_by_strategy(historical_bids)
            
            # 竞争对手对比
            competitor_comparison = self._compare_with_competitors(
                unit_id, historical_bids, competitor_bids
            )
            
            # 中标率趋势
            win_rate_trend = self._analyze_win_rate_trend(historical_bids)
            
            result = {
                "unit_id": unit_id,
                "analysis_period": {
                    "total_bids": total_bids,
                    "successful_bids": successful_bids,
                    "overall_win_rate": round(overall_win_rate, 3)
                },
                "price_range_analysis": price_ranges,
                "time_pattern_analysis": time_patterns,
                "strategy_performance": strategy_performance,
                "competitor_comparison": competitor_comparison,
                "win_rate_trend": win_rate_trend,
                "recommendations": self._generate_win_rate_recommendations(
                    overall_win_rate, price_ranges, strategy_performance
                ),
                "timestamp": datetime.now().isoformat()
            }
            
            return result
            
        except Exception as e:
            self.logger.error(f"中标率计算失败: {str(e)}")
            raise
    
    def identify_bidding_patterns(
        self,
        competitor_data: List[Dict[str, Any]]
    ) -> List[BiddingPattern]:
        """
        识别竞争对手报价模式
        
        Args:
            competitor_data: 竞争对手数据
            
        Returns:
            报价模式列表
        """
        try:
            patterns = []
            
            # 按竞争对手分组分析
            competitors = {}
            for data in competitor_data:
                comp_id = data.get("competitor_id", "unknown")
                if comp_id not in competitors:
                    competitors[comp_id] = []
                competitors[comp_id].append(data)
            
            for comp_id, comp_data in competitors.items():
                if len(comp_data) < 10:  # 数据量太少，跳过
                    continue
                
                # 分析报价分段数
                avg_segments = np.mean([len(d.get("bid_segments", [])) for d in comp_data])
                
                # 分析价格策略
                prices = [d.get("avg_price", 0) for d in comp_data]
                market_avg = self.market_config["avg_market_price"]
                avg_price = np.mean(prices)
                
                if avg_price < market_avg * 0.95:
                    price_strategy = "aggressive"
                elif avg_price > market_avg * 1.05:
                    price_strategy = "conservative"
                else:
                    price_strategy = "adaptive"
                
                # 分析容量策略
                capacities = [d.get("bid_quantity", 0) for d in comp_data]
                max_capacity = max(capacities) if capacities else 0
                avg_capacity = np.mean(capacities) if capacities else 0
                
                if avg_capacity > max_capacity * 0.9:
                    volume_strategy = "full_capacity"
                elif avg_capacity < max_capacity * 0.5:
                    volume_strategy = "partial"
                else:
                    volume_strategy = "flexible"
                
                # 分析时间模式
                peak_bids = len([d for d in comp_data if d.get("time_period", "").startswith("peak")])
                total_bids = len(comp_data)
                
                if peak_bids > total_bids * 0.7:
                    time_pattern = "peak_focused"
                elif peak_bids < total_bids * 0.3:
                    time_pattern = "base_load"
                else:
                    time_pattern = "balanced"
                
                # 计算成功率
                success_rate = len([d for d in comp_data if d.get("status") == "cleared"]) / len(comp_data)
                
                pattern = BiddingPattern(
                    pattern_id=f"pattern-{comp_id}-{int(datetime.now().timestamp())}",
                    competitor_id=comp_id,
                    avg_segments=round(avg_segments, 1),
                    price_strategy=price_strategy,
                    volume_strategy=volume_strategy,
                    time_pattern=time_pattern,
                    success_rate=round(success_rate, 3)
                )
                patterns.append(pattern)
            
            return patterns
            
        except Exception as e:
            self.logger.error(f"报价模式识别失败: {str(e)}")
            raise
    
    def _generate_market_data(self, days: int) -> List[Dict]:
        """生成模拟市场数据"""
        
        market_data = []
        competitors = [f"COMP-{i:03d}" for i in range(1, 16)]  # 15个竞争对手
        
        for day in range(days):
            date = datetime.now() - timedelta(days=days-day)
            
            # 每天24个时段
            for hour in range(24):
                # 市场价格（考虑峰谷差异）
                base_price = 520
                if 9 <= hour <= 11 or 19 <= hour <= 21:  # 峰时
                    price_factor = 1.3
                elif 23 <= hour or hour <= 6:  # 谷时
                    price_factor = 0.8
                else:  # 平时
                    price_factor = 1.0
                
                market_price = base_price * price_factor * (1 + np.random.normal(0, 0.1))
                
                # 生成竞争对手报价
                for comp in competitors:
                    bid_price = market_price * (1 + np.random.normal(0, 0.15))
                    bid_quantity = np.random.uniform(50, 300)
                    
                    # 模拟中标结果
                    clearing_price = market_price * (1 + np.random.normal(0, 0.05))
                    status = "cleared" if bid_price <= clearing_price else "rejected"
                    
                    market_data.append({
                        "date": date.strftime("%Y-%m-%d"),
                        "hour": hour,
                        "competitor_id": comp,
                        "bid_price": round(bid_price, 2),
                        "bid_quantity": round(bid_quantity, 1),
                        "clearing_price": round(clearing_price, 2),
                        "status": status,
                        "market_price": round(market_price, 2)
                    })
        
        return market_data
    
    def _analyze_market_concentration(self, data: List[Dict]) -> Dict[str, float]:
        """分析市场集中度"""
        
        # 计算各竞争对手的市场份额
        competitor_volumes = {}
        total_volume = 0
        
        for record in data:
            if record.get("status") == "cleared":
                comp_id = record.get("competitor_id")
                volume = record.get("bid_quantity", 0)
                
                if comp_id not in competitor_volumes:
                    competitor_volumes[comp_id] = 0
                competitor_volumes[comp_id] += volume
                total_volume += volume
        
        # 计算市场份额
        market_shares = {}
        for comp_id, volume in competitor_volumes.items():
            market_shares[comp_id] = volume / total_volume if total_volume > 0 else 0
        
        # 计算HHI指数
        hhi = sum(share ** 2 for share in market_shares.values())
        
        # 计算CR4（前4名集中度）
        top_4_shares = sorted(market_shares.values(), reverse=True)[:4]
        cr4 = sum(top_4_shares)
        
        return {
            "hhi": round(hhi, 4),
            "cr4": round(cr4, 4),
            "participant_count": len(market_shares),
            "largest_share": round(max(market_shares.values()) if market_shares else 0, 4),
            "concentration_level": "高" if hhi > 0.25 else "中" if hhi > 0.15 else "低"
        }
    
    def _analyze_price_patterns(self, data: List[Dict]) -> Dict[str, float]:
        """分析价格模式"""
        
        prices = [record.get("market_price", 0) for record in data]
        clearing_prices = [record.get("clearing_price", 0) for record in data if record.get("status") == "cleared"]
        
        if not prices:
            return {}
        
        return {
            "avg_market_price": round(np.mean(prices), 2),
            "price_volatility": round(np.std(prices) / np.mean(prices), 4),
            "avg_clearing_price": round(np.mean(clearing_prices), 2) if clearing_prices else 0,
            "price_range": {
                "min": round(min(prices), 2),
                "max": round(max(prices), 2)
            },
            "price_trend": "上升" if prices[-10:] > prices[:10] else "下降" if prices[-10:] < prices[:10] else "稳定"
        }
    
    def _assess_competition_level(self, concentration: Dict, price_analysis: Dict) -> str:
        """评估竞争水平"""
        
        hhi = concentration.get("hhi", 0)
        volatility = price_analysis.get("price_volatility", 0)
        
        if hhi > 0.25 or volatility < 0.05:
            return "低"
        elif hhi > 0.15 or volatility < 0.10:
            return "中"
        else:
            return "高"
    
    def _analyze_market_trends(self, data: List[Dict]) -> List[Dict[str, Any]]:
        """分析市场趋势"""
        
        # 按日期分组
        daily_data = {}
        for record in data:
            date = record.get("date")
            if date not in daily_data:
                daily_data[date] = []
            daily_data[date].append(record)
        
        trends = []
        dates = sorted(daily_data.keys())
        
        for i, date in enumerate(dates[-7:]):  # 最近7天趋势
            day_data = daily_data[date]
            avg_price = np.mean([r.get("market_price", 0) for r in day_data])
            total_volume = sum([r.get("bid_quantity", 0) for r in day_data if r.get("status") == "cleared"])
            
            trends.append({
                "date": date,
                "avg_price": round(avg_price, 2),
                "total_volume": round(total_volume, 1),
                "trend_direction": "上升" if i > 0 and avg_price > trends[i-1]["avg_price"] else "下降" if i > 0 else "稳定"
            })
        
        return trends
    
    def _build_competitor_profiles(self, data: List[Dict]) -> List[CompetitorProfile]:
        """构建竞争对手画像"""
        
        # 按竞争对手分组
        competitor_data = {}
        for record in data:
            comp_id = record.get("competitor_id")
            if comp_id not in competitor_data:
                competitor_data[comp_id] = []
            competitor_data[comp_id].append(record)
        
        profiles = []
        total_market_volume = sum([r.get("bid_quantity", 0) for r in data if r.get("status") == "cleared"])
        
        for comp_id, comp_data in competitor_data.items():
            # 计算基本指标
            total_bids = len(comp_data)
            successful_bids = len([r for r in comp_data if r.get("status") == "cleared"])
            success_rate = successful_bids / total_bids if total_bids > 0 else 0
            
            avg_price = np.mean([r.get("bid_price", 0) for r in comp_data])
            total_volume = sum([r.get("bid_quantity", 0) for r in comp_data if r.get("status") == "cleared"])
            market_share = total_volume / total_market_volume if total_market_volume > 0 else 0
            
            # 策略类型判断
            market_avg = self.market_config["avg_market_price"]
            if avg_price < market_avg * 0.9:
                strategy_type = "aggressive"
            elif avg_price > market_avg * 1.1:
                strategy_type = "conservative"
            else:
                strategy_type = "balanced"
            
            # 风险偏好
            price_volatility = np.std([r.get("bid_price", 0) for r in comp_data])
            if price_volatility > market_avg * 0.2:
                risk_preference = "high"
            elif price_volatility < market_avg * 0.1:
                risk_preference = "low"
            else:
                risk_preference = "medium"
            
            profile = CompetitorProfile(
                competitor_id=comp_id,
                name=f"竞争对手-{comp_id.split('-')[1]}",
                market_share=round(market_share, 4),
                avg_bid_price=round(avg_price, 2),
                success_rate=round(success_rate, 3),
                total_capacity=round(max([r.get("bid_quantity", 0) for r in comp_data]), 1),
                active_units=1,  # 简化
                strategy_type=strategy_type,
                risk_preference=risk_preference
            )
            profiles.append(profile)
        
        # 按市场份额排序
        profiles.sort(key=lambda x: x.market_share, reverse=True)
        return profiles[:10]  # 返回前10名
    
    def _generate_recommendations(
        self,
        concentration: Dict,
        price_analysis: Dict,
        competition_level: str,
        profiles: List[CompetitorProfile]
    ) -> List[str]:
        """生成策略建议"""
        
        recommendations = []
        
        # 基于竞争水平的建议
        if competition_level == "高":
            recommendations.append("市场竞争激烈，建议采用灵活的定价策略，关注成本控制")
            recommendations.append("考虑差异化竞争，避免价格战")
        elif competition_level == "低":
            recommendations.append("市场集中度较高，可以适当提高报价获取更多利润")
            recommendations.append("关注主要竞争对手的策略变化")
        
        # 基于价格波动的建议
        volatility = price_analysis.get("price_volatility", 0)
        if volatility > 0.15:
            recommendations.append("价格波动较大，建议加强风险管理，采用保守策略")
        elif volatility < 0.05:
            recommendations.append("价格相对稳定，可以采用更积极的报价策略")
        
        # 基于竞争对手分析的建议
        if profiles:
            top_competitor = profiles[0]
            if top_competitor.strategy_type == "aggressive":
                recommendations.append(f"主要竞争对手{top_competitor.name}采用激进策略，建议关注其报价模式")
            
            avg_success_rate = np.mean([p.success_rate for p in profiles])
            if avg_success_rate > 0.7:
                recommendations.append("市场整体中标率较高，可以适当提高报价")
        
        return recommendations
    
    def _generate_historical_bids(self, unit_id: str, count: int) -> List[Dict]:
        """生成模拟历史报价数据"""
        
        bids = []
        for i in range(count):
            date = datetime.now() - timedelta(days=i)
            
            bid = {
                "bid_id": f"bid-{unit_id}-{i}",
                "unit_id": unit_id,
                "date": date.strftime("%Y-%m-%d"),
                "bid_price": round(520 + np.random.normal(0, 50), 2),
                "bid_quantity": round(np.random.uniform(100, 300), 1),
                "strategy": np.random.choice(["conservative", "balanced", "aggressive"]),
                "status": np.random.choice(["cleared", "rejected"], p=[0.7, 0.3]),
                "clearing_price": round(520 + np.random.normal(0, 30), 2)
            }
            bids.append(bid)
        
        return bids
    
    def _analyze_win_rate_by_price(self, bids: List[Dict]) -> Dict[str, Any]:
        """按价格区间分析中标率"""
        
        # 价格分段
        prices = [bid.get("bid_price", 0) for bid in bids]
        if not prices:
            return {}
        
        min_price, max_price = min(prices), max(prices)
        price_ranges = []
        
        for i in range(5):  # 5个价格区间
            range_min = min_price + (max_price - min_price) * i / 5
            range_max = min_price + (max_price - min_price) * (i + 1) / 5
            
            range_bids = [bid for bid in bids if range_min <= bid.get("bid_price", 0) < range_max]
            if range_bids:
                win_rate = len([bid for bid in range_bids if bid.get("status") == "cleared"]) / len(range_bids)
                price_ranges.append({
                    "range": f"{range_min:.0f}-{range_max:.0f}",
                    "bid_count": len(range_bids),
                    "win_rate": round(win_rate, 3),
                    "avg_price": round(np.mean([bid.get("bid_price", 0) for bid in range_bids]), 2)
                })
        
        return {"price_ranges": price_ranges}
    
    def _analyze_win_rate_by_time(self, bids: List[Dict]) -> Dict[str, Any]:
        """按时间模式分析中标率"""
        
        # 简化：按月份分析
        monthly_data = {}
        for bid in bids:
            date_str = bid.get("date", "")
            if date_str:
                month = date_str[:7]  # YYYY-MM
                if month not in monthly_data:
                    monthly_data[month] = []
                monthly_data[month].append(bid)
        
        monthly_analysis = []
        for month, month_bids in monthly_data.items():
            win_rate = len([bid for bid in month_bids if bid.get("status") == "cleared"]) / len(month_bids)
            monthly_analysis.append({
                "period": month,
                "bid_count": len(month_bids),
                "win_rate": round(win_rate, 3)
            })
        
        return {"monthly_analysis": monthly_analysis}
    
    def _analyze_win_rate_by_strategy(self, bids: List[Dict]) -> Dict[str, Any]:
        """按策略分析中标率"""
        
        strategy_data = {}
        for bid in bids:
            strategy = bid.get("strategy", "unknown")
            if strategy not in strategy_data:
                strategy_data[strategy] = []
            strategy_data[strategy].append(bid)
        
        strategy_analysis = []
        for strategy, strategy_bids in strategy_data.items():
            win_rate = len([bid for bid in strategy_bids if bid.get("status") == "cleared"]) / len(strategy_bids)
            avg_price = np.mean([bid.get("bid_price", 0) for bid in strategy_bids])
            
            strategy_analysis.append({
                "strategy": strategy,
                "bid_count": len(strategy_bids),
                "win_rate": round(win_rate, 3),
                "avg_price": round(avg_price, 2)
            })
        
        return {"strategy_analysis": strategy_analysis}
    
    def _compare_with_competitors(self, unit_id: str, bids: List[Dict], competitor_bids: Optional[List[Dict]]) -> Dict[str, Any]:
        """与竞争对手对比"""
        
        if not competitor_bids:
            return {"message": "无竞争对手数据"}
        
        # 计算自己的指标
        own_win_rate = len([bid for bid in bids if bid.get("status") == "cleared"]) / len(bids)
        own_avg_price = np.mean([bid.get("bid_price", 0) for bid in bids])
        
        # 计算竞争对手平均指标
        comp_win_rate = len([bid for bid in competitor_bids if bid.get("status") == "cleared"]) / len(competitor_bids)
        comp_avg_price = np.mean([bid.get("bid_price", 0) for bid in competitor_bids])
        
        return {
            "own_performance": {
                "win_rate": round(own_win_rate, 3),
                "avg_price": round(own_avg_price, 2)
            },
            "competitor_average": {
                "win_rate": round(comp_win_rate, 3),
                "avg_price": round(comp_avg_price, 2)
            },
            "relative_performance": {
                "win_rate_diff": round(own_win_rate - comp_win_rate, 3),
                "price_diff": round(own_avg_price - comp_avg_price, 2)
            }
        }
    
    def _analyze_win_rate_trend(self, bids: List[Dict]) -> List[Dict[str, Any]]:
        """分析中标率趋势"""
        
        # 按日期排序
        sorted_bids = sorted(bids, key=lambda x: x.get("date", ""))
        
        # 计算滑动窗口中标率
        window_size = 10
        trends = []
        
        for i in range(window_size, len(sorted_bids), 5):  # 每5个数据点计算一次
            window_bids = sorted_bids[i-window_size:i]
            win_rate = len([bid for bid in window_bids if bid.get("status") == "cleared"]) / len(window_bids)
            
            trends.append({
                "period": window_bids[-1].get("date", ""),
                "win_rate": round(win_rate, 3),
                "sample_size": len(window_bids)
            })
        
        return trends
    
    def _generate_win_rate_recommendations(
        self,
        overall_rate: float,
        price_analysis: Dict,
        strategy_performance: Dict
    ) -> List[str]:
        """生成中标率改进建议"""
        
        recommendations = []
        
        if overall_rate < 0.5:
            recommendations.append("整体中标率偏低，建议降低报价或调整策略")
        elif overall_rate > 0.8:
            recommendations.append("中标率较高，可以适当提高报价增加收益")
        
        # 基于价格区间分析的建议
        price_ranges = price_analysis.get("price_ranges", [])
        if price_ranges:
            best_range = max(price_ranges, key=lambda x: x["win_rate"])
            recommendations.append(f"在{best_range['range']}元/MWh价格区间中标率最高({best_range['win_rate']:.1%})")
        
        # 基于策略分析的建议
        strategy_analysis = strategy_performance.get("strategy_analysis", [])
        if strategy_analysis:
            best_strategy = max(strategy_analysis, key=lambda x: x["win_rate"])
            recommendations.append(f"{best_strategy['strategy']}策略表现最佳，中标率{best_strategy['win_rate']:.1%}")
        
        return recommendations
