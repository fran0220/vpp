"""
浙江省电力交易辅助系统 - 风险管理 API 端点
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
import uuid
import json

from app.core.database import get_db, redis_client
from app.services.var_calculator import VaRCalculator, PortfolioPosition
from app.services.risk_monitor import RiskMonitor, RiskLimits
from sqlalchemy.orm import Session

router = APIRouter()

# 初始化服务
var_calculator = VaRCalculator()
risk_monitor = RiskMonitor()


# 请求模型
class PortfolioPositionRequest(BaseModel):
    unit_id: str
    quantity: float
    current_price: float
    cost_basis: float


class VaRCalculationRequest(BaseModel):
    portfolio: List[PortfolioPositionRequest]
    confidence_levels: List[float] = [0.95, 0.99]
    time_horizon: int = 1
    method: str = "monte_carlo"  # historical | monte_carlo | parametric
    simulation_runs: int = 10000


class StressTestRequest(BaseModel):
    portfolio: List[PortfolioPositionRequest]
    stress_scenarios: List[Dict[str, Any]]


class RiskLimitsRequest(BaseModel):
    max_var_95: float = 1000000
    max_var_99: float = 1500000
    max_position_size: float = 500
    max_portfolio_value: float = 10000000
    max_daily_loss: float = 500000
    max_concentration: float = 0.3


@router.post("/calculate-var")
async def calculate_var(request: VaRCalculationRequest):
    """
    计算投资组合VaR
    
    支持多种计算方法：历史模拟法、蒙特卡洛法、参数法
    """
    try:
        # 转换请求数据为内部格式
        portfolio = [
            PortfolioPosition(
                unit_id=pos.unit_id,
                quantity=pos.quantity,
                current_price=pos.current_price,
                cost_basis=pos.cost_basis,
                market_value=pos.quantity * pos.current_price
            )
            for pos in request.portfolio
        ]
        
        # 计算VaR
        var_results = var_calculator.calculate_var(
            portfolio=portfolio,
            confidence_levels=request.confidence_levels,
            time_horizon=request.time_horizon,
            method=request.method,
            simulation_runs=request.simulation_runs
        )
        
        # 计算成分VaR
        component_var = var_calculator.calculate_component_var(
            portfolio=portfolio,
            confidence_level=0.95,
            method=request.method
        )
        
        # 获取风险指标汇总
        portfolio_value = sum(pos.market_value for pos in portfolio)
        risk_summary = var_calculator.get_risk_metrics_summary(var_results, portfolio_value)
        
        # 构建响应
        result = {
            "calculation_id": f"var-{uuid.uuid4().hex[:8]}",
            "portfolio_summary": {
                "total_positions": len(portfolio),
                "total_value": portfolio_value,
                "total_quantity": sum(pos.quantity for pos in portfolio)
            },
            "var_results": [
                {
                    "confidence_level": result.confidence_level,
                    "var_value": result.var_value,
                    "expected_shortfall": result.expected_shortfall,
                    "method": result.method,
                    "time_horizon": result.time_horizon,
                    "calculation_date": result.calculation_date.isoformat()
                }
                for result in var_results
            ],
            "component_var": component_var,
            "risk_summary": risk_summary,
            "calculation_parameters": {
                "method": request.method,
                "confidence_levels": request.confidence_levels,
                "time_horizon": request.time_horizon,
                "simulation_runs": request.simulation_runs if request.method == "monte_carlo" else None
            },
            "timestamp": datetime.now().isoformat()
        }
        
        # 缓存计算结果
        cache_key = f"var_calculation:{result['calculation_id']}"
        redis_client.set(cache_key, json.dumps(result, ensure_ascii=False, default=str), ex=1800)
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"VaR计算失败: {str(e)}")


@router.post("/stress-test")
async def perform_stress_test(request: StressTestRequest):
    """
    执行压力测试
    
    模拟极端市场情景下的投资组合表现
    """
    try:
        # 转换请求数据
        portfolio = [
            PortfolioPosition(
                unit_id=pos.unit_id,
                quantity=pos.quantity,
                current_price=pos.current_price,
                cost_basis=pos.cost_basis,
                market_value=pos.quantity * pos.current_price
            )
            for pos in request.portfolio
        ]
        
        # 执行压力测试
        stress_results = var_calculator.stress_test(
            portfolio=portfolio,
            stress_scenarios=request.stress_scenarios
        )
        
        # 分析压力测试结果
        worst_case_scenario = min(stress_results, key=lambda x: x["total_pnl_change"])
        best_case_scenario = max(stress_results, key=lambda x: x["total_pnl_change"])
        
        portfolio_value = sum(pos.market_value for pos in portfolio)
        
        result = {
            "stress_test_id": f"stress-{uuid.uuid4().hex[:8]}",
            "portfolio_value": portfolio_value,
            "scenarios_tested": len(stress_results),
            "stress_results": stress_results,
            "summary": {
                "worst_case": {
                    "scenario": worst_case_scenario["scenario_name"],
                    "pnl_change": worst_case_scenario["total_pnl_change"],
                    "loss_percentage": round(worst_case_scenario["total_pnl_change"] / portfolio_value * 100, 2) if portfolio_value > 0 else 0
                },
                "best_case": {
                    "scenario": best_case_scenario["scenario_name"],
                    "pnl_change": best_case_scenario["total_pnl_change"],
                    "gain_percentage": round(best_case_scenario["total_pnl_change"] / portfolio_value * 100, 2) if portfolio_value > 0 else 0
                },
                "average_impact": round(sum(r["total_pnl_change"] for r in stress_results) / len(stress_results), 2)
            },
            "timestamp": datetime.now().isoformat()
        }
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"压力测试失败: {str(e)}")


@router.post("/monitor-risk")
async def monitor_portfolio_risk(
    portfolio: List[PortfolioPositionRequest],
    risk_limits: Optional[RiskLimitsRequest] = None
):
    """
    实时风险监控
    
    监控投资组合风险并生成预警
    """
    try:
        # 转换请求数据
        portfolio_positions = [
            PortfolioPosition(
                unit_id=pos.unit_id,
                quantity=pos.quantity,
                current_price=pos.current_price,
                cost_basis=pos.cost_basis,
                market_value=pos.quantity * pos.current_price
            )
            for pos in portfolio
        ]
        
        # 设置风险限额
        if risk_limits:
            risk_limits_obj = RiskLimits(
                max_var_95=risk_limits.max_var_95,
                max_var_99=risk_limits.max_var_99,
                max_position_size=risk_limits.max_position_size,
                max_portfolio_value=risk_limits.max_portfolio_value,
                max_daily_loss=risk_limits.max_daily_loss,
                max_concentration=risk_limits.max_concentration
            )
        else:
            risk_limits_obj = None
        
        # 执行风险监控
        monitoring_result = risk_monitor.monitor_portfolio_risk(
            portfolio=portfolio_positions,
            risk_limits=risk_limits_obj
        )
        
        return monitoring_result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"风险监控失败: {str(e)}")


@router.get("/risk-dashboard")
async def get_risk_dashboard(
    portfolio_data: Optional[str] = None
):
    """
    获取风险管理仪表盘数据
    
    提供实时风险概览和关键指标
    """
    try:
        # 如果没有提供组合数据，使用模拟数据
        if portfolio_data:
            portfolio_dict = json.loads(portfolio_data)
            portfolio = [
                PortfolioPosition(
                    unit_id=pos["unit_id"],
                    quantity=pos["quantity"],
                    current_price=pos["current_price"],
                    cost_basis=pos["cost_basis"],
                    market_value=pos["quantity"] * pos["current_price"]
                )
                for pos in portfolio_dict
            ]
        else:
            # 使用模拟组合数据
            portfolio = [
                PortfolioPosition(
                    unit_id="UNIT-001",
                    quantity=200.0,
                    current_price=520.0,
                    cost_basis=480.0,
                    market_value=104000.0
                ),
                PortfolioPosition(
                    unit_id="UNIT-002",
                    quantity=150.0,
                    current_price=535.0,
                    cost_basis=500.0,
                    market_value=80250.0
                ),
                PortfolioPosition(
                    unit_id="UNIT-003",
                    quantity=300.0,
                    current_price=510.0,
                    cost_basis=490.0,
                    market_value=153000.0
                )
            ]
        
        # 获取仪表盘数据
        dashboard_data = risk_monitor.get_risk_dashboard_data(portfolio)
        
        return dashboard_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取风险仪表盘失败: {str(e)}")


@router.get("/risk-alerts")
async def get_risk_alerts(
    level: Optional[str] = None,
    unit_id: Optional[str] = None,
    limit: int = 50
):
    """
    获取风险预警列表
    
    Args:
        level: 预警级别筛选 (info|warning|critical|emergency)
        unit_id: 机组ID筛选
        limit: 返回数量限制
    """
    try:
        # 获取预警历史
        alerts = risk_monitor.alerts_history
        
        # 应用筛选条件
        if level:
            alerts = [alert for alert in alerts if alert.level.value == level]
        
        if unit_id:
            alerts = [alert for alert in alerts if alert.unit_id == unit_id]
        
        # 按时间倒序排列
        alerts = sorted(alerts, key=lambda x: x.timestamp, reverse=True)[:limit]
        
        # 转换为响应格式
        result = {
            "total_alerts": len(alerts),
            "alerts": [
                {
                    "alert_id": alert.alert_id,
                    "level": alert.level.value,
                    "risk_type": alert.risk_type,
                    "message": alert.message,
                    "current_value": alert.current_value,
                    "threshold_value": alert.threshold_value,
                    "unit_id": alert.unit_id,
                    "timestamp": alert.timestamp.isoformat()
                }
                for alert in alerts
            ],
            "filters_applied": {
                "level": level,
                "unit_id": unit_id,
                "limit": limit
            }
        }
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取风险预警失败: {str(e)}")


@router.get("/risk-limits")
async def get_current_risk_limits():
    """获取当前风险限额配置"""
    try:
        limits = risk_monitor.risk_limits
        
        result = {
            "max_var_95": limits.max_var_95,
            "max_var_99": limits.max_var_99,
            "max_position_size": limits.max_position_size,
            "max_portfolio_value": limits.max_portfolio_value,
            "max_daily_loss": limits.max_daily_loss,
            "max_concentration": limits.max_concentration,
            "last_updated": datetime.now().isoformat()
        }
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取风险限额失败: {str(e)}")


@router.put("/risk-limits")
async def update_risk_limits(request: RiskLimitsRequest):
    """更新风险限额配置"""
    try:
        # 更新风险限额
        risk_monitor.risk_limits = RiskLimits(
            max_var_95=request.max_var_95,
            max_var_99=request.max_var_99,
            max_position_size=request.max_position_size,
            max_portfolio_value=request.max_portfolio_value,
            max_daily_loss=request.max_daily_loss,
            max_concentration=request.max_concentration
        )
        
        result = {
            "message": "风险限额更新成功",
            "updated_limits": {
                "max_var_95": request.max_var_95,
                "max_var_99": request.max_var_99,
                "max_position_size": request.max_position_size,
                "max_portfolio_value": request.max_portfolio_value,
                "max_daily_loss": request.max_daily_loss,
                "max_concentration": request.max_concentration
            },
            "timestamp": datetime.now().isoformat()
        }
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"更新风险限额失败: {str(e)}")
