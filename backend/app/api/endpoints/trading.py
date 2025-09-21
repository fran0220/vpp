"""
浙江省电力交易辅助系统 - 交易管理 API 端点
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import Response
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
import random
import uuid
import json
import numpy as np

from app.core.database import get_db, redis_client
from app.services.bidding_optimizer import BiddingOptimizer, MarketCondition
from app.services.cost_predictor import CostPredictor
from app.services.competitor_analyzer import CompetitorAnalyzer
from app.services.revenue_simulator import RevenueSimulator, RevenueScenario
from sqlalchemy.orm import Session

router = APIRouter()

# 初始化服务
bidding_optimizer = BiddingOptimizer()
cost_predictor = CostPredictor()
competitor_analyzer = CompetitorAnalyzer()
revenue_simulator = RevenueSimulator()

# 请求模型
class OptimizationRequest(BaseModel):
    unitId: str
    stationType: str = "thermal"  # thermal | gas | hydro | wind | solar | nuclear
    strategy: str = "balanced"  # conservative | balanced | aggressive
    strategyTemplate: Optional[str] = None
    costCurve: List[Dict[str, float]]
    riskTolerance: str = "medium"  # low | medium | high
    marketCondition: str = "normal"  # normal | volatile | crisis
    capacity: Optional[float] = None  # 机组容量 MW
    useAdvancedOptimization: bool = True  # 是否使用高级优化算法

class BidSubmission(BaseModel):
    unitId: str
    bids: List[Dict[str, float]]  # [{"quantity": 100, "price": 500}, ...]
    strategy: str
    validUntil: datetime

class CostPredictionRequest(BaseModel):
    unitId: str
    stationType: str
    capacity: float
    forecastHours: int = 24
    currentConditions: Optional[Dict[str, Any]] = None

@router.post("/optimize")
async def optimize_bidding_strategy(request: OptimizationRequest):
    """
    报价策略优化 - 增强版

    使用高级优化算法生成最优报价建议
    """
    try:
        if request.useAdvancedOptimization:
            # 使用新的高级优化引擎
            return await _advanced_optimization(request)
        else:
            # 使用原有的简化优化逻辑
            return await _simple_optimization(request)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"报价优化失败: {str(e)}")


async def _advanced_optimization(request: OptimizationRequest):
    """高级优化算法"""

    # 构建市场条件
    market_condition = MarketCondition(
        avg_price=520.0 + random.uniform(-50, 50),
        price_volatility=0.12 if request.marketCondition == "normal" else 0.25,
        demand_forecast=8500.0 + random.uniform(-500, 500),
        supply_forecast=9200.0 + random.uniform(-300, 300),
        competition_level="medium" if request.marketCondition == "normal" else "high"
    )

    # 执行优化
    optimization_result = bidding_optimizer.optimize_bidding_strategy(
        unit_id=request.unitId,
        cost_curve=request.costCurve,
        strategy=request.strategy,
        market_condition=market_condition,
        risk_tolerance=request.riskTolerance
    )

    # 转换为API响应格式
    suggested_bids = [
        {
            "quantity": bid.quantity,
            "price": bid.price,
            "probability": bid.probability,
            "cost": bid.cost
        }
        for bid in optimization_result.suggested_bids
    ]

    result = {
        "optimizationId": optimization_result.optimization_id,
        "strategy": optimization_result.strategy,
        "suggestedBids": suggested_bids,
        "estimatedRevenue": optimization_result.estimated_revenue,
        "expectedProfit": optimization_result.expected_profit,
        "riskAssessment": {
            "score": optimization_result.risk_score,
            "level": "low" if optimization_result.risk_score < 30 else "medium" if optimization_result.risk_score < 60 else "high",
            "confidenceLevel": optimization_result.confidence_level
        },
        "alternativeStrategies": optimization_result.alternative_strategies,
        "cached": False,
        "computeTime": optimization_result.compute_time,
        "timestamp": optimization_result.timestamp.isoformat(),
        "modelVersion": "advanced_v1.0"
    }

    # 缓存优化结果
    cache_key = f"optimization:{optimization_result.optimization_id}"
    redis_client.set(cache_key, json.dumps(result, ensure_ascii=False, default=str), ex=300)

    return result


async def _simple_optimization(request: OptimizationRequest):
    """简化优化算法（保持向后兼容）"""

    # 生成优化 ID
    optimization_id = f"opt-{uuid.uuid4().hex[:8]}"

    # 模拟优化计算时间
    import time
    start_time = time.time()

    # 基于策略生成报价建议
    strategy_multipliers = {
        "conservative": 0.9,
        "balanced": 1.0,
        "aggressive": 1.1
    }

    multiplier = strategy_multipliers.get(request.strategy, 1.0)

    # 生成分段报价建议
    suggested_bids = []

    for i, segment in enumerate(request.costCurve):
        # 基于成本和策略计算建议价格
        base_price = segment["price"]
        market_premium = random.uniform(50, 150)  # 市场溢价
        strategy_adjustment = base_price * (multiplier - 1)

        suggested_price = base_price + market_premium + strategy_adjustment

        # 计算中标概率（简化模型）
        market_price = 520 + random.uniform(-50, 100)
        probability = max(0.1, min(0.95, 1 - (suggested_price - market_price) / market_price))

        suggested_bids.append({
            "quantity": segment["power"],
            "price": round(suggested_price, 2),
            "probability": round(probability, 2),
            "cost": segment.get("marginal_cost", base_price * 0.8)
        })

    # 计算预期收益
    estimated_revenue = sum(
        bid["quantity"] * bid["price"] * bid["probability"]
        for bid in suggested_bids
    )

    # 风险评估
    risk_factors = []
    if request.marketCondition == "volatile":
        risk_factors.append("price_volatility")
    if request.riskTolerance == "high":
        risk_factors.append("demand_uncertainty")

    risk_level = "high" if len(risk_factors) > 1 else "medium" if risk_factors else "low"

    # 生成替代策略
    alternative_strategies = []
    for alt_strategy in ["conservative", "balanced", "aggressive"]:
        if alt_strategy != request.strategy:
            alt_multiplier = strategy_multipliers[alt_strategy]
            alt_revenue = estimated_revenue * (0.8 + 0.4 * alt_multiplier)
            alternative_strategies.append({
                "name": alt_strategy,
                "estimatedRevenue": round(alt_revenue, 2)
            })

    compute_time = time.time() - start_time

    result = {
        "optimizationId": optimization_id,
        "strategy": request.strategy,
        "suggestedBids": suggested_bids,
        "estimatedRevenue": round(estimated_revenue, 2),
        "riskAssessment": {
            "level": risk_level,
            "factors": risk_factors
        },
        "alternativeStrategies": alternative_strategies,
        "cached": False,
        "computeTime": round(compute_time, 2),
        "timestamp": datetime.now().isoformat(),
        "modelVersion": "simple_v1.0"
    }

    # 缓存优化结果
    cache_key = f"optimization:{optimization_id}"
    redis_client.set(cache_key, json.dumps(result, ensure_ascii=False), ex=300)

    return result


@router.post("/predict-cost")
async def predict_generation_cost(request: CostPredictionRequest):
    """
    发电成本预测

    基于机器学习模型预测发电成本
    """
    try:
        # 执行成本预测
        cost_forecast = cost_predictor.predict_cost(
            unit_id=request.unitId,
            station_type=request.stationType,
            forecast_hours=request.forecastHours,
            current_conditions=request.currentConditions
        )

        # 获取成本分解
        cost_breakdown = cost_predictor.get_cost_breakdown(cost_forecast)

        # 转换为API响应格式
        cost_components = [
            {
                "hour": i,
                "fuelCost": component.fuel_cost,
                "operationCost": component.operation_cost,
                "environmentalCost": component.environmental_cost,
                "startupCost": component.startup_cost,
                "totalCost": component.total_cost
            }
            for i, component in enumerate(cost_forecast.cost_components)
        ]

        result = {
            "unitId": cost_forecast.unit_id,
            "stationType": request.stationType,
            "forecastDate": cost_forecast.forecast_date.isoformat(),
            "timeHorizon": cost_forecast.time_horizon,
            "costComponents": cost_components,
            "costBreakdown": cost_breakdown,
            "confidenceInterval": cost_forecast.confidence_interval,
            "accuracyScore": cost_forecast.accuracy_score,
            "modelVersion": cost_forecast.model_version
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"成本预测失败: {str(e)}")


@router.post("/optimize-cost-curve")
async def optimize_cost_curve(
    unit_id: str,
    station_type: str,
    capacity: float,
    target_hours: int = 24
):
    """
    优化成本曲线

    生成分段成本曲线，用于报价优化
    """
    try:
        # 生成优化的成本曲线
        cost_curve = cost_predictor.optimize_cost_curve(
            unit_id=unit_id,
            station_type=station_type,
            capacity_mw=capacity,
            target_hours=target_hours
        )

        result = {
            "unitId": unit_id,
            "stationType": station_type,
            "capacity": capacity,
            "costCurve": cost_curve,
            "segmentCount": len(cost_curve),
            "totalCapacity": sum(segment["power"] for segment in cost_curve),
            "avgCost": round(sum(segment["price"] for segment in cost_curve) / len(cost_curve), 2),
            "timestamp": datetime.now().isoformat()
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"成本曲线优化失败: {str(e)}")


@router.get("/history")
async def get_bidding_history(
    page: int = 1, 
    limit: int = 10,
    unit_id: Optional[str] = None,
    status: Optional[str] = None
):
    """
    获取历史报价记录
    
    Args:
        page: 页码
        limit: 每页数量
        unit_id: 机组ID筛选
        status: 状态筛选 (submitted | cleared | rejected)
    """
    try:
        # 生成模拟历史数据
        statuses = ["cleared", "submitted", "rejected"]
        history_data = []
        
        total_records = 100  # 模拟总记录数
        start_index = (page - 1) * limit
        
        for i in range(limit):
            record_id = f"sub-{uuid.uuid4().hex[:8]}"
            record_status = random.choice(statuses) if not status else status
            
            # 生成时间戳（最近30天内）
            days_ago = random.randint(0, 30)
            hours_ago = random.randint(0, 23)
            timestamp = datetime.now() - timedelta(days=days_ago, hours=hours_ago)
            
            record = {
                "id": record_id,
                "unitId": unit_id or f"UNIT-{random.randint(1, 5):03d}",
                "timestamp": timestamp.isoformat(),
                "status": record_status,
                "strategy": random.choice(["conservative", "balanced", "aggressive"]),
                "totalQuantity": round(random.uniform(100, 500), 1),
                "avgPrice": round(random.uniform(450, 600), 2)
            }
            
            # 如果是已出清状态，添加出清信息
            if record_status == "cleared":
                record.update({
                    "clearedQuantity": round(record["totalQuantity"] * random.uniform(0.6, 1.0), 1),
                    "clearedPrice": round(record["avgPrice"] * random.uniform(0.95, 1.05), 2),
                    "revenue": round(random.uniform(50000, 200000), 2)
                })
            
            history_data.append(record)
        
        return {
            "data": history_data,
            "pagination": {
                "total": total_records,
                "page": page,
                "limit": limit,
                "totalPages": (total_records + limit - 1) // limit
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取历史记录失败: {str(e)}")

@router.post("/submit")
async def submit_bid(bid: BidSubmission):
    """
    提交报价
    
    将优化后的报价提交到交易系统
    """
    try:
        # 生成提交ID
        submission_id = f"sub-{uuid.uuid4().hex[:8]}"
        
        # 验证报价数据
        if not bid.bids:
            raise HTTPException(status_code=400, detail="报价数据不能为空")
        
        total_quantity = sum(b["quantity"] for b in bid.bids)
        if total_quantity <= 0:
            raise HTTPException(status_code=400, detail="总报价电量必须大于0")
        
        # 模拟提交处理
        submission_result = {
            "submissionId": submission_id,
            "unitId": bid.unitId,
            "status": "submitted",
            "totalQuantity": total_quantity,
            "bidCount": len(bid.bids),
            "strategy": bid.strategy,
            "submittedAt": datetime.now().isoformat(),
            "validUntil": bid.validUntil.isoformat(),
            "estimatedResult": {
                "expectedClearance": round(total_quantity * random.uniform(0.7, 0.95), 1),
                "expectedRevenue": round(sum(b["quantity"] * b["price"] for b in bid.bids) * random.uniform(0.8, 1.0), 2)
            }
        }
        
        # 保存提交记录
        import json
        cache_key = f"submission:{submission_id}"
        redis_client.set(cache_key, json.dumps(submission_result, ensure_ascii=False), ex=3600)
        
        return submission_result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"提交报价失败: {str(e)}")

@router.get("/strategies")
async def get_strategy_templates():
    """
    获取策略模板
    
    返回预定义的报价策略模板
    """
    try:
        templates = [
            {
                "id": "conservative",
                "name": "保守策略",
                "description": "成本加成模式，确保基本收益，风险较低",
                "riskLevel": "low",
                "expectedReturn": "稳定",
                "parameters": {
                    "costMultiplier": 1.1,
                    "riskTolerance": "low",
                    "marketSensitivity": 0.3
                }
            },
            {
                "id": "balanced",
                "name": "平衡策略", 
                "description": "风险收益平衡，适应性调整",
                "riskLevel": "medium",
                "expectedReturn": "中等",
                "parameters": {
                    "costMultiplier": 1.2,
                    "riskTolerance": "medium",
                    "marketSensitivity": 0.6
                }
            },
            {
                "id": "aggressive",
                "name": "激进策略",
                "description": "市场跟随模式，追求最大收益，风险较高",
                "riskLevel": "high", 
                "expectedReturn": "高收益",
                "parameters": {
                    "costMultiplier": 1.4,
                    "riskTolerance": "high",
                    "marketSensitivity": 0.9
                }
            }
        ]
        
        return {
            "templates": templates,
            "defaultStrategy": "balanced",
            "lastUpdated": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取策略模板失败: {str(e)}")

@router.get("/market-analysis")
async def get_market_analysis(
    analysis_period_days: int = 30,
    use_advanced_analysis: bool = True
):
    """
    获取市场分析数据 - 增强版

    返回竞争对手分析、市场趋势等信息
    """
    try:
        if use_advanced_analysis:
            # 使用高级市场分析
            market_analysis = competitor_analyzer.analyze_market_competition(
                analysis_period_days=analysis_period_days
            )

            # 转换为API响应格式
            result = {
                "analysis_id": market_analysis.analysis_id,
                "analysis_date": market_analysis.analysis_date.isoformat(),
                "market_concentration": market_analysis.market_concentration,
                "price_analysis": market_analysis.price_analysis,
                "competition_level": market_analysis.competition_level,
                "market_trends": market_analysis.market_trends,
                "competitors": [
                    {
                        "id": profile.competitor_id,
                        "name": profile.name,
                        "marketShare": profile.market_share,
                        "avgPrice": profile.avg_bid_price,
                        "successRate": profile.success_rate,
                        "totalCapacity": profile.total_capacity,
                        "strategy": profile.strategy_type,
                        "riskPreference": profile.risk_preference
                    }
                    for profile in market_analysis.competitor_profiles
                ],
                "recommendations": market_analysis.recommendations,
                "analysis_parameters": {
                    "period_days": analysis_period_days,
                    "method": "advanced_analysis"
                }
            }

            return result
        else:
            # 使用原有的简化分析
            return await _simple_market_analysis()

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取市场分析失败: {str(e)}")


async def _simple_market_analysis():
    """简化市场分析（保持向后兼容）"""

    # 生成竞争对手分析
    competitors = []
    for i in range(5):
        competitor = {
            "name": f"竞争对手-{i+1}",
            "marketShare": round(random.uniform(0.05, 0.25), 3),
            "avgPrice": round(random.uniform(480, 580), 2),
            "successRate": round(random.uniform(0.6, 0.9), 3),
            "strategy": random.choice(["conservative", "balanced", "aggressive"])
        }
        competitors.append(competitor)

    # 市场集中度分析
    market_concentration = {
        "hhi": round(random.uniform(0.15, 0.35), 3),  # Herfindahl指数
        "cr4": round(random.uniform(0.4, 0.7), 3),    # 前4名集中度
        "competitionLevel": random.choice(["激烈", "适中", "温和"])
    }

    # 价格分析
    price_analysis = {
        "currentAvgPrice": round(random.uniform(500, 550), 2),
        "priceRange": {
            "min": round(random.uniform(450, 480), 2),
            "max": round(random.uniform(580, 620), 2)
        },
        "volatility": round(random.uniform(0.08, 0.15), 3),
        "trend": random.choice(["上升", "下降", "稳定"])
    }

    return {
        "competitors": competitors,
        "marketConcentration": market_concentration,
        "priceAnalysis": price_analysis,
        "recommendations": [
            "建议关注主要竞争对手的报价策略变化",
            "当前市场竞争激烈，建议采用灵活的定价策略",
            "价格波动较大，注意控制风险敞口"
        ],
        "lastUpdated": datetime.now().isoformat(),
        "method": "simple_analysis"
    }


@router.post("/analyze-win-rate")
async def analyze_win_rate(
    unit_id: str,
    analysis_period_days: int = 90,
    include_competitor_comparison: bool = True
):
    """
    中标率分析

    分析指定机组的中标率表现和改进建议
    """
    try:
        # 执行中标率分析
        win_rate_analysis = competitor_analyzer.calculate_win_rates(
            unit_id=unit_id,
            historical_bids=None,  # 使用模拟数据
            competitor_bids=None if not include_competitor_comparison else []
        )

        return win_rate_analysis

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"中标率分析失败: {str(e)}")


@router.get("/competitor-patterns")
async def get_competitor_patterns(
    analysis_period_days: int = 60
):
    """
    竞争对手报价模式分析

    识别竞争对手的报价策略和行为模式
    """
    try:
        # 生成模拟竞争对手数据
        competitor_data = []
        competitors = [f"COMP-{i:03d}" for i in range(1, 11)]

        for comp_id in competitors:
            for day in range(analysis_period_days):
                date = datetime.now() - timedelta(days=day)

                # 模拟报价数据
                bid_data = {
                    "competitor_id": comp_id,
                    "date": date.strftime("%Y-%m-%d"),
                    "avg_price": round(520 + random.uniform(-100, 100), 2),
                    "bid_quantity": round(random.uniform(100, 400), 1),
                    "bid_segments": [
                        {"quantity": random.uniform(50, 150), "price": random.uniform(480, 580)}
                        for _ in range(random.randint(2, 6))
                    ],
                    "time_period": random.choice(["peak", "off-peak", "normal"]),
                    "status": random.choice(["cleared", "rejected"], p=[0.7, 0.3])
                }
                competitor_data.append(bid_data)

        # 识别报价模式
        patterns = competitor_analyzer.identify_bidding_patterns(competitor_data)

        # 转换为API响应格式
        result = {
            "analysis_period_days": analysis_period_days,
            "competitors_analyzed": len(set(d["competitor_id"] for d in competitor_data)),
            "patterns": [
                {
                    "pattern_id": pattern.pattern_id,
                    "competitor_id": pattern.competitor_id,
                    "avg_segments": pattern.avg_segments,
                    "price_strategy": pattern.price_strategy,
                    "volume_strategy": pattern.volume_strategy,
                    "time_pattern": pattern.time_pattern,
                    "success_rate": pattern.success_rate
                }
                for pattern in patterns
            ],
            "pattern_summary": {
                "most_common_price_strategy": max(
                    set(p.price_strategy for p in patterns),
                    key=lambda x: sum(1 for p in patterns if p.price_strategy == x)
                ) if patterns else "unknown",
                "avg_success_rate": round(
                    sum(p.success_rate for p in patterns) / len(patterns), 3
                ) if patterns else 0,
                "strategy_distribution": {
                    strategy: len([p for p in patterns if p.price_strategy == strategy])
                    for strategy in set(p.price_strategy for p in patterns)
                } if patterns else {}
            },
            "timestamp": datetime.now().isoformat()
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"竞争对手模式分析失败: {str(e)}")


class RevenueSimulationRequest(BaseModel):
    unit_id: str
    capacity_mw: float
    cost_curve: List[Dict[str, float]]
    time_horizon_days: int = 30
    simulation_runs: int = 1000
    custom_scenarios: Optional[List[Dict[str, Any]]] = None


@router.post("/simulate-revenue")
async def simulate_revenue(request: RevenueSimulationRequest):
    """
    收益模拟分析

    使用蒙特卡洛方法模拟不同市场场景下的收益表现
    """
    try:
        # 转换自定义场景
        scenarios = None
        if request.custom_scenarios:
            scenarios = [
                RevenueScenario(
                    scenario_id=s.get("scenario_id", f"custom_{i}"),
                    name=s.get("name", f"自定义场景{i+1}"),
                    description=s.get("description", ""),
                    probability=s.get("probability", 0.25),
                    price_multiplier=s.get("price_multiplier", 1.0),
                    volume_multiplier=s.get("volume_multiplier", 1.0),
                    cost_multiplier=s.get("cost_multiplier", 1.0)
                )
                for i, s in enumerate(request.custom_scenarios)
            ]

        # 执行收益模拟
        simulation_result = revenue_simulator.simulate_revenue(
            unit_id=request.unit_id,
            capacity_mw=request.capacity_mw,
            cost_curve=request.cost_curve,
            time_horizon_days=request.time_horizon_days,
            simulation_runs=request.simulation_runs,
            custom_scenarios=scenarios
        )

        # 转换为API响应格式
        result = {
            "simulation_id": simulation_result.simulation_id,
            "unit_id": simulation_result.unit_id,
            "simulation_date": simulation_result.simulation_date.isoformat(),
            "time_horizon": simulation_result.time_horizon,
            "simulation_runs": request.simulation_runs,
            "scenarios": [
                {
                    "scenario_id": s.scenario_id,
                    "name": s.name,
                    "description": s.description,
                    "probability": s.probability,
                    "price_multiplier": s.price_multiplier,
                    "volume_multiplier": s.volume_multiplier,
                    "cost_multiplier": s.cost_multiplier
                }
                for s in simulation_result.scenarios
            ],
            "statistics": simulation_result.statistics,
            "risk_metrics": simulation_result.risk_metrics,
            "confidence_intervals": simulation_result.confidence_intervals,
            "revenue_distribution": {
                "percentiles": {
                    "p5": round(np.percentile([r.net_revenue for r in simulation_result.revenue_components], 5), 2),
                    "p25": round(np.percentile([r.net_revenue for r in simulation_result.revenue_components], 25), 2),
                    "p50": round(np.percentile([r.net_revenue for r in simulation_result.revenue_components], 50), 2),
                    "p75": round(np.percentile([r.net_revenue for r in simulation_result.revenue_components], 75), 2),
                    "p95": round(np.percentile([r.net_revenue for r in simulation_result.revenue_components], 95), 2)
                }
            }
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"收益模拟失败: {str(e)}")


class SensitivityAnalysisRequest(BaseModel):
    unit_id: str
    capacity_mw: float
    cost_curve: List[Dict[str, float]]
    sensitivity_factors: Optional[List[str]] = None


@router.post("/sensitivity-analysis")
async def perform_sensitivity_analysis(request: SensitivityAnalysisRequest):
    """
    敏感性分析

    分析不同因素对收益的影响程度
    """
    try:
        # 执行敏感性分析
        sensitivity_result = revenue_simulator.sensitivity_analysis(
            unit_id=request.unit_id,
            capacity_mw=request.capacity_mw,
            cost_curve=request.cost_curve,
            sensitivity_factors=request.sensitivity_factors
        )

        return sensitivity_result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"敏感性分析失败: {str(e)}")


class ScenarioComparisonRequest(BaseModel):
    unit_id: str
    capacity_mw: float
    cost_curve: List[Dict[str, float]]
    scenarios: List[Dict[str, Any]]


@router.post("/scenario-comparison")
async def compare_scenarios(request: ScenarioComparisonRequest):
    """
    场景对比分析

    比较不同场景下的收益表现
    """
    try:
        # 转换场景数据
        scenario_objects = [
            RevenueScenario(
                scenario_id=s.get("scenario_id", f"scenario_{i}"),
                name=s.get("name", f"场景{i+1}"),
                description=s.get("description", ""),
                probability=s.get("probability", 1.0 / len(request.scenarios)),
                price_multiplier=s.get("price_multiplier", 1.0),
                volume_multiplier=s.get("volume_multiplier", 1.0),
                cost_multiplier=s.get("cost_multiplier", 1.0)
            )
            for i, s in enumerate(request.scenarios)
        ]

        # 执行场景对比
        comparison_result = revenue_simulator.scenario_comparison(
            unit_id=request.unit_id,
            capacity_mw=request.capacity_mw,
            cost_curve=request.cost_curve,
            scenarios=scenario_objects
        )

        return comparison_result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"场景对比分析失败: {str(e)}")


@router.get("/revenue-forecast")
async def get_revenue_forecast(
    unit_id: str,
    capacity_mw: float = 300.0,
    forecast_days: int = 30
):
    """
    收益预测

    基于历史数据和市场趋势预测未来收益
    """
    try:
        # 生成简化的成本曲线
        cost_curve = [
            {"power": capacity_mw * 0.3, "price": 420},
            {"power": capacity_mw * 0.4, "price": 480},
            {"power": capacity_mw * 0.3, "price": 550}
        ]

        # 执行收益模拟（使用预定义场景）
        simulation_result = revenue_simulator.simulate_revenue(
            unit_id=unit_id,
            capacity_mw=capacity_mw,
            cost_curve=cost_curve,
            time_horizon_days=forecast_days,
            simulation_runs=500
        )

        # 构建预测结果
        revenue_components = simulation_result.revenue_components

        # 按场景分组统计
        scenario_stats = {}
        for component in revenue_components:
            # 简化：根据收益水平判断场景
            if component.net_revenue > simulation_result.statistics["mean_revenue"] * 1.2:
                scenario = "optimistic"
            elif component.net_revenue < simulation_result.statistics["mean_revenue"] * 0.8:
                scenario = "pessimistic"
            else:
                scenario = "base"

            if scenario not in scenario_stats:
                scenario_stats[scenario] = []
            scenario_stats[scenario].append(component.net_revenue)

        # 计算各场景统计
        scenario_summary = {}
        for scenario, revenues in scenario_stats.items():
            scenario_summary[scenario] = {
                "count": len(revenues),
                "probability": round(len(revenues) / len(revenue_components), 3),
                "mean_revenue": round(np.mean(revenues), 2),
                "std_revenue": round(np.std(revenues), 2)
            }

        result = {
            "unit_id": unit_id,
            "forecast_period": forecast_days,
            "capacity_mw": capacity_mw,
            "forecast_summary": {
                "expected_revenue": simulation_result.statistics["mean_revenue"],
                "revenue_range": {
                    "min": simulation_result.statistics["min_revenue"],
                    "max": simulation_result.statistics["max_revenue"]
                },
                "confidence_interval": simulation_result.confidence_intervals["revenue_95_ci"],
                "volatility": simulation_result.statistics["revenue_volatility"]
            },
            "scenario_breakdown": scenario_summary,
            "risk_assessment": {
                "var_95": simulation_result.risk_metrics["var_95"],
                "max_drawdown": simulation_result.risk_metrics["max_drawdown"],
                "risk_level": "高" if simulation_result.risk_metrics["max_drawdown"] > 0.2 else "中" if simulation_result.risk_metrics["max_drawdown"] > 0.1 else "低"
            },
            "recommendations": self._generate_revenue_recommendations(simulation_result),
            "forecast_date": datetime.now().isoformat()
        }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"收益预测失败: {str(e)}")


def _generate_revenue_recommendations(simulation_result) -> List[str]:
    """生成收益优化建议"""

    recommendations = []

    # 基于风险指标的建议
    if simulation_result.risk_metrics["max_drawdown"] > 0.2:
        recommendations.append("最大回撤较高，建议加强风险管理，考虑对冲策略")

    # 基于收益波动的建议
    if simulation_result.statistics["revenue_volatility"] > 0.3:
        recommendations.append("收益波动较大，建议多元化投资组合，降低单一资产风险")

    # 基于利润率的建议
    avg_margin = simulation_result.statistics.get("mean_profit_margin", 0)
    if avg_margin < 0.1:
        recommendations.append("利润率偏低，建议优化成本结构或提高报价策略")
    elif avg_margin > 0.3:
        recommendations.append("利润率较高，可以考虑适当降低报价提高中标率")

    # 基于VaR的建议
    var_ratio = abs(simulation_result.risk_metrics["var_95"]) / simulation_result.statistics["mean_revenue"]
    if var_ratio > 0.2:
        recommendations.append("风险价值比较高，建议设置止损机制")

    return recommendations


# 前端需要但缺失的API端点

@router.get("/records")
async def get_trading_records(
    page: int = 1,
    size: int = 20,
    unit_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    """
    获取交易记录 - 与 /history 功能相同，为前端兼容性添加
    """
    return await get_bidding_history(page, size, unit_id)


@router.post("/export")
async def export_trading_data(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    unit_id: Optional[str] = None,
    format: str = "excel"
):
    """
    导出交易数据
    """
    try:
        # 生成导出任务ID
        export_task_id = f"export_{uuid.uuid4().hex[:8]}"
        
        # 模拟导出数据准备
        export_data = {
            "task_id": export_task_id,
            "status": "completed",
            "format": format,
            "start_date": start_date or (datetime.now() - timedelta(days=30)).isoformat(),
            "end_date": end_date or datetime.now().isoformat(),
            "unit_id": unit_id,
            "record_count": random.randint(50, 200),
            "file_size": f"{random.randint(100, 500)}KB",
            "download_url": f"/api/trading/download/{export_task_id}",
            "created_at": datetime.now().isoformat(),
            "expires_at": (datetime.now() + timedelta(hours=24)).isoformat()
        }
        
        # 缓存导出任务信息
        if redis_client:
            await redis_client.setex(
                f"export_task:{export_task_id}",
                24 * 3600,  # 24小时过期
                json.dumps(export_data)
            )
        
        return {
            "success": True,
            "message": "导出任务创建成功",
            "data": export_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出失败: {str(e)}")


@router.get("/download/{task_id}")
async def download_trading_export(task_id: str):
    """
    下载导出文件
    """
    try:
        # 从缓存获取任务信息
        if redis_client:
            task_data = await redis_client.get(f"export_task:{task_id}")
            if task_data:
                task_info = json.loads(task_data)
                
                # 生成模拟CSV内容
                csv_content = "交易ID,机组ID,交易时间,报价策略,总电量(MW),平均价格(元/MWh),状态,净收益(万元)\n"
                
                for i in range(task_info.get("record_count", 50)):
                    csv_content += f"T{i+1:04d},UNIT-{random.randint(1,5):03d},"
                    csv_content += f"{(datetime.now() - timedelta(days=random.randint(1,30))).strftime('%Y-%m-%d %H:%M:%S')},"
                    csv_content += f"{random.choice(['conservative', 'balanced', 'aggressive'])},"
                    csv_content += f"{random.randint(100,500)},{random.randint(400,600)},"
                    csv_content += f"{random.choice(['cleared', 'submitted', 'rejected'])},"
                    csv_content += f"{random.randint(10,50)}\n"
                
                return Response(
                    content=csv_content,
                    media_type="text/csv",
                    headers={"Content-Disposition": f"attachment; filename=trading_export_{task_id}.csv"}
                )
        
        raise HTTPException(status_code=404, detail="导出任务不存在或已过期")
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"下载失败: {str(e)}")
