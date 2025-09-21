"""
浙江省电力交易辅助系统 - 风险监控服务

实现实时风险监控、预警系统和风险报告生成
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime, timedelta
from dataclasses import dataclass
from enum import Enum
import logging
import json

from .var_calculator import VaRCalculator, VaRResult, PortfolioPosition

logger = logging.getLogger(__name__)


class AlertLevel(Enum):
    """预警级别"""
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"
    EMERGENCY = "emergency"


@dataclass
class RiskAlert:
    """风险预警"""
    alert_id: str
    level: AlertLevel
    risk_type: str
    message: str
    current_value: float
    threshold_value: float
    unit_id: Optional[str] = None
    timestamp: datetime = None
    
    def __post_init__(self):
        if self.timestamp is None:
            self.timestamp = datetime.now()


@dataclass
class RiskMetrics:
    """风险指标"""
    var_95: float
    var_99: float
    expected_shortfall: float
    portfolio_value: float
    risk_ratio: float
    volatility: float
    max_drawdown: float
    sharpe_ratio: float
    calculation_time: datetime


@dataclass
class RiskLimits:
    """风险限额"""
    max_var_95: float = 1000000  # 95% VaR限额
    max_var_99: float = 1500000  # 99% VaR限额
    max_position_size: float = 500  # 单个持仓限额 (MW)
    max_portfolio_value: float = 10000000  # 组合价值限额
    max_daily_loss: float = 500000  # 日最大损失限额
    max_concentration: float = 0.3  # 最大集中度 (30%)


class RiskMonitor:
    """风险监控引擎"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.var_calculator = VaRCalculator()
        self.risk_limits = RiskLimits()
        self.alerts_history = []
        
        # 风险监控配置
        self.monitoring_config = {
            "var_check_interval": 300,  # VaR检查间隔 (秒)
            "position_check_interval": 60,  # 持仓检查间隔 (秒)
            "alert_retention_days": 30,  # 预警保留天数
            "risk_report_frequency": "daily"  # 风险报告频率
        }
        
        # 风险阈值配置
        self.risk_thresholds = {
            "var_95_warning": 0.8,    # VaR 95% 警告阈值 (80%限额)
            "var_95_critical": 0.95,  # VaR 95% 严重阈值 (95%限额)
            "var_99_warning": 0.8,    # VaR 99% 警告阈值
            "var_99_critical": 0.95,  # VaR 99% 严重阈值
            "position_warning": 0.8,  # 持仓警告阈值
            "position_critical": 0.95, # 持仓严重阈值
            "concentration_warning": 0.25,  # 集中度警告阈值
            "concentration_critical": 0.3   # 集中度严重阈值
        }
    
    def monitor_portfolio_risk(
        self,
        portfolio: List[PortfolioPosition],
        risk_limits: Optional[RiskLimits] = None
    ) -> Dict[str, Any]:
        """
        监控投资组合风险
        
        Args:
            portfolio: 投资组合持仓
            risk_limits: 风险限额（可选）
            
        Returns:
            风险监控结果
        """
        try:
            if risk_limits:
                self.risk_limits = risk_limits
            
            # 1. 计算风险指标
            risk_metrics = self._calculate_risk_metrics(portfolio)
            
            # 2. 检查风险限额
            limit_violations = self._check_risk_limits(portfolio, risk_metrics)
            
            # 3. 生成风险预警
            alerts = self._generate_risk_alerts(portfolio, risk_metrics, limit_violations)
            
            # 4. 计算风险评分
            risk_score = self._calculate_risk_score(risk_metrics, limit_violations)
            
            # 5. 生成监控报告
            monitoring_result = {
                "monitoring_time": datetime.now().isoformat(),
                "portfolio_summary": self._get_portfolio_summary(portfolio),
                "risk_metrics": {
                    "var_95": risk_metrics.var_95,
                    "var_99": risk_metrics.var_99,
                    "expected_shortfall": risk_metrics.expected_shortfall,
                    "portfolio_value": risk_metrics.portfolio_value,
                    "risk_ratio": risk_metrics.risk_ratio,
                    "volatility": risk_metrics.volatility,
                    "max_drawdown": risk_metrics.max_drawdown,
                    "sharpe_ratio": risk_metrics.sharpe_ratio
                },
                "risk_limits": {
                    "max_var_95": self.risk_limits.max_var_95,
                    "max_var_99": self.risk_limits.max_var_99,
                    "max_position_size": self.risk_limits.max_position_size,
                    "max_portfolio_value": self.risk_limits.max_portfolio_value
                },
                "limit_violations": limit_violations,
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
                "risk_score": risk_score,
                "overall_status": self._get_overall_risk_status(risk_score, alerts)
            }
            
            # 保存预警历史
            self.alerts_history.extend(alerts)
            self._cleanup_old_alerts()
            
            return monitoring_result
            
        except Exception as e:
            self.logger.error(f"风险监控失败: {str(e)}")
            raise
    
    def _calculate_risk_metrics(self, portfolio: List[PortfolioPosition]) -> RiskMetrics:
        """计算风险指标"""
        
        # 计算VaR
        var_results = self.var_calculator.calculate_var(
            portfolio, confidence_levels=[0.95, 0.99], method="monte_carlo"
        )
        
        var_95 = next((r.var_value for r in var_results if r.confidence_level == 0.95), 0)
        var_99 = next((r.var_value for r in var_results if r.confidence_level == 0.99), 0)
        expected_shortfall = next((r.expected_shortfall for r in var_results if r.confidence_level == 0.95), 0)
        
        # 计算组合价值
        portfolio_value = sum(pos.market_value for pos in portfolio)
        
        # 计算风险比率
        risk_ratio = (var_95 / portfolio_value * 100) if portfolio_value > 0 else 0
        
        # 计算波动率（简化）
        volatility = 0.15  # 假设年化波动率15%
        
        # 计算最大回撤（简化）
        max_drawdown = var_99 / portfolio_value if portfolio_value > 0 else 0
        
        # 计算夏普比率（简化）
        expected_return = 0.08  # 假设年化收益8%
        risk_free_rate = 0.03   # 假设无风险利率3%
        sharpe_ratio = (expected_return - risk_free_rate) / volatility if volatility > 0 else 0
        
        return RiskMetrics(
            var_95=var_95,
            var_99=var_99,
            expected_shortfall=expected_shortfall,
            portfolio_value=portfolio_value,
            risk_ratio=risk_ratio,
            volatility=volatility,
            max_drawdown=max_drawdown,
            sharpe_ratio=sharpe_ratio,
            calculation_time=datetime.now()
        )
    
    def _check_risk_limits(
        self, 
        portfolio: List[PortfolioPosition], 
        risk_metrics: RiskMetrics
    ) -> List[Dict[str, Any]]:
        """检查风险限额违规"""
        
        violations = []
        
        # 检查VaR限额
        if risk_metrics.var_95 > self.risk_limits.max_var_95:
            violations.append({
                "type": "var_95_limit",
                "description": "95% VaR超过限额",
                "current_value": risk_metrics.var_95,
                "limit_value": self.risk_limits.max_var_95,
                "excess": risk_metrics.var_95 - self.risk_limits.max_var_95
            })
        
        if risk_metrics.var_99 > self.risk_limits.max_var_99:
            violations.append({
                "type": "var_99_limit",
                "description": "99% VaR超过限额",
                "current_value": risk_metrics.var_99,
                "limit_value": self.risk_limits.max_var_99,
                "excess": risk_metrics.var_99 - self.risk_limits.max_var_99
            })
        
        # 检查单个持仓限额
        for position in portfolio:
            if position.quantity > self.risk_limits.max_position_size:
                violations.append({
                    "type": "position_size_limit",
                    "description": f"持仓 {position.unit_id} 超过限额",
                    "unit_id": position.unit_id,
                    "current_value": position.quantity,
                    "limit_value": self.risk_limits.max_position_size,
                    "excess": position.quantity - self.risk_limits.max_position_size
                })
        
        # 检查组合价值限额
        if risk_metrics.portfolio_value > self.risk_limits.max_portfolio_value:
            violations.append({
                "type": "portfolio_value_limit",
                "description": "组合价值超过限额",
                "current_value": risk_metrics.portfolio_value,
                "limit_value": self.risk_limits.max_portfolio_value,
                "excess": risk_metrics.portfolio_value - self.risk_limits.max_portfolio_value
            })
        
        # 检查集中度
        if portfolio:
            max_position_value = max(pos.market_value for pos in portfolio)
            concentration = max_position_value / risk_metrics.portfolio_value
            
            if concentration > self.risk_limits.max_concentration:
                violations.append({
                    "type": "concentration_limit",
                    "description": "持仓集中度过高",
                    "current_value": concentration,
                    "limit_value": self.risk_limits.max_concentration,
                    "excess": concentration - self.risk_limits.max_concentration
                })
        
        return violations
    
    def _generate_risk_alerts(
        self,
        portfolio: List[PortfolioPosition],
        risk_metrics: RiskMetrics,
        violations: List[Dict[str, Any]]
    ) -> List[RiskAlert]:
        """生成风险预警"""
        
        alerts = []
        
        # VaR预警
        var_95_ratio = risk_metrics.var_95 / self.risk_limits.max_var_95
        if var_95_ratio >= self.risk_thresholds["var_95_critical"]:
            alerts.append(RiskAlert(
                alert_id=f"var95-{int(datetime.now().timestamp())}",
                level=AlertLevel.CRITICAL,
                risk_type="var_95",
                message=f"95% VaR达到严重水平: {risk_metrics.var_95:.2f}元 (限额: {self.risk_limits.max_var_95:.2f}元)",
                current_value=risk_metrics.var_95,
                threshold_value=self.risk_limits.max_var_95
            ))
        elif var_95_ratio >= self.risk_thresholds["var_95_warning"]:
            alerts.append(RiskAlert(
                alert_id=f"var95-{int(datetime.now().timestamp())}",
                level=AlertLevel.WARNING,
                risk_type="var_95",
                message=f"95% VaR接近限额: {risk_metrics.var_95:.2f}元 (限额: {self.risk_limits.max_var_95:.2f}元)",
                current_value=risk_metrics.var_95,
                threshold_value=self.risk_limits.max_var_95
            ))
        
        # 持仓预警
        for position in portfolio:
            position_ratio = position.quantity / self.risk_limits.max_position_size
            if position_ratio >= self.risk_thresholds["position_critical"]:
                alerts.append(RiskAlert(
                    alert_id=f"pos-{position.unit_id}-{int(datetime.now().timestamp())}",
                    level=AlertLevel.CRITICAL,
                    risk_type="position_size",
                    message=f"持仓 {position.unit_id} 达到严重水平: {position.quantity:.1f}MW",
                    current_value=position.quantity,
                    threshold_value=self.risk_limits.max_position_size,
                    unit_id=position.unit_id
                ))
            elif position_ratio >= self.risk_thresholds["position_warning"]:
                alerts.append(RiskAlert(
                    alert_id=f"pos-{position.unit_id}-{int(datetime.now().timestamp())}",
                    level=AlertLevel.WARNING,
                    risk_type="position_size",
                    message=f"持仓 {position.unit_id} 接近限额: {position.quantity:.1f}MW",
                    current_value=position.quantity,
                    threshold_value=self.risk_limits.max_position_size,
                    unit_id=position.unit_id
                ))
        
        # 违规预警
        for violation in violations:
            alert_level = AlertLevel.EMERGENCY if violation["type"] in ["var_99_limit"] else AlertLevel.CRITICAL
            alerts.append(RiskAlert(
                alert_id=f"violation-{violation['type']}-{int(datetime.now().timestamp())}",
                level=alert_level,
                risk_type=violation["type"],
                message=f"风险限额违规: {violation['description']}",
                current_value=violation["current_value"],
                threshold_value=violation["limit_value"],
                unit_id=violation.get("unit_id")
            ))
        
        return alerts
    
    def _calculate_risk_score(
        self, 
        risk_metrics: RiskMetrics, 
        violations: List[Dict[str, Any]]
    ) -> float:
        """计算综合风险评分 (0-100)"""
        
        score = 0
        
        # VaR评分 (40分)
        var_score = min(40, (risk_metrics.var_95 / self.risk_limits.max_var_95) * 40)
        score += var_score
        
        # 波动率评分 (20分)
        volatility_score = min(20, risk_metrics.volatility * 100)
        score += volatility_score
        
        # 集中度评分 (20分)
        if risk_metrics.portfolio_value > 0:
            # 简化集中度计算
            concentration_score = min(20, 15)  # 假设中等集中度
            score += concentration_score
        
        # 违规惩罚 (20分)
        violation_penalty = min(20, len(violations) * 5)
        score += violation_penalty
        
        return round(min(100, score), 1)
    
    def _get_portfolio_summary(self, portfolio: List[PortfolioPosition]) -> Dict[str, Any]:
        """获取组合摘要"""
        
        if not portfolio:
            return {"total_positions": 0, "total_value": 0, "total_quantity": 0}
        
        total_value = sum(pos.market_value for pos in portfolio)
        total_quantity = sum(pos.quantity for pos in portfolio)
        
        return {
            "total_positions": len(portfolio),
            "total_value": round(total_value, 2),
            "total_quantity": round(total_quantity, 1),
            "avg_price": round(total_value / total_quantity, 2) if total_quantity > 0 else 0,
            "largest_position": max(pos.quantity for pos in portfolio),
            "position_distribution": [
                {
                    "unit_id": pos.unit_id,
                    "quantity": pos.quantity,
                    "value": pos.market_value,
                    "percentage": round(pos.market_value / total_value * 100, 1) if total_value > 0 else 0
                }
                for pos in sorted(portfolio, key=lambda x: x.market_value, reverse=True)
            ]
        }
    
    def _get_overall_risk_status(self, risk_score: float, alerts: List[RiskAlert]) -> str:
        """获取整体风险状态"""
        
        # 检查是否有紧急预警
        if any(alert.level == AlertLevel.EMERGENCY for alert in alerts):
            return "emergency"
        
        # 检查是否有严重预警
        if any(alert.level == AlertLevel.CRITICAL for alert in alerts):
            return "critical"
        
        # 基于风险评分判断
        if risk_score >= 80:
            return "high"
        elif risk_score >= 60:
            return "medium"
        elif risk_score >= 40:
            return "low"
        else:
            return "minimal"
    
    def _cleanup_old_alerts(self):
        """清理过期预警"""
        
        cutoff_date = datetime.now() - timedelta(days=self.monitoring_config["alert_retention_days"])
        self.alerts_history = [
            alert for alert in self.alerts_history 
            if alert.timestamp > cutoff_date
        ]
    
    def get_risk_dashboard_data(self, portfolio: List[PortfolioPosition]) -> Dict[str, Any]:
        """获取风险仪表盘数据"""
        
        try:
            # 执行风险监控
            monitoring_result = self.monitor_portfolio_risk(portfolio)
            
            # 构建仪表盘数据
            dashboard_data = {
                "summary": {
                    "overall_status": monitoring_result["overall_status"],
                    "risk_score": monitoring_result["risk_score"],
                    "total_alerts": len(monitoring_result["alerts"]),
                    "critical_alerts": len([a for a in monitoring_result["alerts"] if a["level"] == "critical"]),
                    "portfolio_value": monitoring_result["risk_metrics"]["portfolio_value"]
                },
                "risk_metrics": monitoring_result["risk_metrics"],
                "alerts": monitoring_result["alerts"][:10],  # 最近10个预警
                "limit_utilization": {
                    "var_95": round(monitoring_result["risk_metrics"]["var_95"] / monitoring_result["risk_limits"]["max_var_95"] * 100, 1),
                    "var_99": round(monitoring_result["risk_metrics"]["var_99"] / monitoring_result["risk_limits"]["max_var_99"] * 100, 1),
                    "portfolio_value": round(monitoring_result["risk_metrics"]["portfolio_value"] / monitoring_result["risk_limits"]["max_portfolio_value"] * 100, 1)
                },
                "portfolio_summary": monitoring_result["portfolio_summary"],
                "last_updated": datetime.now().isoformat()
            }
            
            return dashboard_data
            
        except Exception as e:
            self.logger.error(f"获取风险仪表盘数据失败: {str(e)}")
            raise
