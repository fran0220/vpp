"""
浙江省电力交易辅助系统 - 仪表盘 API 端点
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any
from datetime import datetime, timedelta
import random
import math

from app.core.database import get_db, redis_client
from app.services.data_simulator import MarketPriceSimulator
from sqlalchemy.orm import Session

router = APIRouter()

# 创建数据模拟器实例
market_simulator = MarketPriceSimulator()

@router.get("/")
async def get_dashboard_data():
    """
    获取仪表盘数据
    
    返回仪表盘所需的关键实时数据，包括：
    - 实时电价
    - 机组状态
    - 风险等级
    - 告警信息
    - 预计收益
    - 市场趋势
    """
    try:
        # 先尝试从缓存获取数据
        cache_key = "dashboard:realtime_data"
        cached_data = redis_client.get(cache_key)
        
        if cached_data:
            import json
            return json.loads(cached_data)
        
        # 生成模拟数据
        current_time = datetime.now()
        
        # 生成实时电价（基于正弦波 + 随机波动）
        hour = current_time.hour
        base_price = 500 + 200 * math.sin((hour - 6) * math.pi / 12)  # 峰谷电价模拟
        price_volatility = random.uniform(0.95, 1.05)  # ±5% 波动
        realtime_price = round(base_price * price_volatility, 2)
        
        # 计算价格变化趋势
        previous_price = base_price * random.uniform(0.98, 1.02)
        price_change = ((realtime_price - previous_price) / previous_price) * 100
        trend = "rising" if price_change > 0 else "falling" if price_change < 0 else "stable"
        
        # 生成机组状态
        unit_statuses = ["running", "standby", "maintenance"]
        unit_status = random.choice(unit_statuses)
        
        # 生成风险等级
        risk_levels = ["low", "medium", "high"]
        risk_weights = [0.5, 0.3, 0.2]  # 低风险概率更高
        risk_level = random.choices(risk_levels, weights=risk_weights)[0]
        
        # 根据风险等级生成风险分数
        risk_score_ranges = {
            "low": (10, 40),
            "medium": (40, 70),
            "high": (70, 95)
        }
        risk_score = round(random.uniform(*risk_score_ranges[risk_level]), 1)
        
        # 生成告警信息
        alerts = []
        if risk_level == "high":
            alerts.append({
                "id": 1,
                "level": "error",
                "message": "单日亏损已达预算 8%，触发二级警报阈值。",
                "timestamp": current_time.isoformat()
            })
        elif risk_level == "medium":
            alerts.append({
                "id": 2,
                "level": "warning", 
                "message": "单日亏损已达预算 4%，接近一级警报阈值。",
                "timestamp": current_time.isoformat()
            })
        
        if unit_status == "maintenance":
            alerts.append({
                "id": 3,
                "level": "info",
                "message": "机组 UNIT-001 正在进行计划性维护。",
                "timestamp": current_time.isoformat()
            })
        
        # 生成预计收益
        base_profit = 15000
        profit_factor = 1.2 if trend == "rising" else 0.8 if trend == "falling" else 1.0
        projected_profit = round(base_profit * profit_factor * random.uniform(0.9, 1.1), 2)
        
        # 构建响应数据
        dashboard_data = {
            "realtimePrice": realtime_price,
            "priceChange": round(price_change, 2),
            "unitStatus": unit_status,
            "riskLevel": risk_level,
            "riskScore": risk_score,
            "alerts": alerts,
            "projectedProfit": projected_profit,
            "marketTrend": trend,
            "lastUpdate": current_time.isoformat(),
            "additionalMetrics": {
                "totalCapacity": 500.0,  # MW
                "currentOutput": round(random.uniform(200, 450), 1),
                "efficiency": round(random.uniform(0.92, 0.98), 3),
                "dailyRevenue": round(random.uniform(80000, 120000), 2),
                "monthlyTarget": 2500000.0,
                "achievementRate": round(random.uniform(0.85, 1.15), 3)
            }
        }
        
        # 缓存数据（30秒过期）
        import json
        redis_client.set(
            cache_key, 
            json.dumps(dashboard_data, ensure_ascii=False), 
            ex=30
        )
        
        return dashboard_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取仪表盘数据失败: {str(e)}")

@router.get("/market-trend")
async def get_market_trend(hours: int = 24):
    """
    获取市场趋势数据
    
    Args:
        hours: 获取过去多少小时的数据，默认24小时
    
    Returns:
        包含价格趋势、交易量等历史数据
    """
    try:
        # 生成历史价格数据
        current_time = datetime.now()
        trend_data = []
        
        for i in range(hours):
            timestamp = current_time - timedelta(hours=hours-i-1)
            hour = timestamp.hour
            
            # 基于时间生成价格（模拟峰谷电价）
            base_price = 500 + 200 * math.sin((hour - 6) * math.pi / 12)
            price = round(base_price * random.uniform(0.95, 1.05), 2)
            
            # 生成交易量
            volume = round(random.uniform(800, 1500), 1)
            
            trend_data.append({
                "timestamp": timestamp.isoformat(),
                "price": price,
                "volume": volume,
                "hour": hour
            })
        
        return {
            "data": trend_data,
            "summary": {
                "avgPrice": round(sum(d["price"] for d in trend_data) / len(trend_data), 2),
                "maxPrice": max(d["price"] for d in trend_data),
                "minPrice": min(d["price"] for d in trend_data),
                "totalVolume": round(sum(d["volume"] for d in trend_data), 1),
                "priceVolatility": round(random.uniform(0.05, 0.15), 3)
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取市场趋势数据失败: {str(e)}")

@router.get("/risk-analysis")
async def get_risk_analysis():
    """
    获取风险分析数据
    
    Returns:
        详细的风险分析指标和建议
    """
    try:
        # 生成风险分析数据
        risk_factors = [
            {
                "name": "价格波动风险",
                "level": random.choice(["low", "medium", "high"]),
                "score": round(random.uniform(20, 80), 1),
                "description": "市场电价波动对收益的影响"
            },
            {
                "name": "需求预测风险", 
                "level": random.choice(["low", "medium", "high"]),
                "score": round(random.uniform(15, 70), 1),
                "description": "电力需求预测不准确的风险"
            },
            {
                "name": "设备故障风险",
                "level": random.choice(["low", "medium"]),
                "score": round(random.uniform(10, 50), 1),
                "description": "发电设备故障导致的损失风险"
            },
            {
                "name": "政策变化风险",
                "level": random.choice(["low", "medium"]),
                "score": round(random.uniform(5, 40), 1),
                "description": "电力市场政策调整的影响"
            }
        ]
        
        # 计算综合风险分数
        total_risk_score = sum(factor["score"] for factor in risk_factors) / len(risk_factors)
        
        # 生成风险建议
        recommendations = []
        if total_risk_score > 60:
            recommendations.append("建议采用保守的报价策略，降低风险敞口")
            recommendations.append("增加对冲措施，分散投资组合")
        elif total_risk_score > 40:
            recommendations.append("保持平衡的风险收益策略")
            recommendations.append("密切关注市场动态，适时调整策略")
        else:
            recommendations.append("当前风险水平较低，可考虑适度激进策略")
            recommendations.append("把握市场机会，提高收益水平")
        
        return {
            "overallRiskScore": round(total_risk_score, 1),
            "riskLevel": "high" if total_risk_score > 60 else "medium" if total_risk_score > 40 else "low",
            "riskFactors": risk_factors,
            "recommendations": recommendations,
            "lastUpdated": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取风险分析数据失败: {str(e)}")
