"""
风险管理相关模型
"""

from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, Text, Enum
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class RiskLevel(enum.Enum):
    """风险等级枚举"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AlertLevel(enum.Enum):
    """告警等级枚举"""
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class RiskType(enum.Enum):
    """风险类型枚举"""
    PRICE = "price"
    MARKET = "market"
    OPERATIONAL = "operational"
    CREDIT = "credit"
    SYSTEM = "system"


class RiskAssessment(Base):
    """风险评估表"""
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(String(100), unique=True, nullable=False, index=True)
    
    # 评估时间
    assessment_date = Column(DateTime(timezone=True), nullable=False, index=True)
    
    # 风险指标
    price_volatility = Column(Float, default=0.0)  # 价格波动率
    price_deviation = Column(Float, default=0.0)  # 价格偏离度
    market_liquidity = Column(Float, default=0.0)  # 市场流动性
    concentration_risk = Column(Float, default=0.0)  # 集中度风险
    system_reliability = Column(Float, default=0.0)  # 系统可靠性
    data_quality = Column(Float, default=0.0)  # 数据质量
    counterparty_risk = Column(Float, default=0.0)  # 交易对手风险
    settlement_risk = Column(Float, default=0.0)  # 结算风险
    
    # 综合评估
    overall_risk_score = Column(Float, nullable=False)  # 综合风险评分
    risk_level = Column(Enum(RiskLevel), nullable=False)  # 风险等级
    
    # 评估结果
    summary = Column(Text)  # 风险摘要
    recommendations = Column(Text)  # 建议措施 (JSON)
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<RiskAssessment(assessment_id='{self.assessment_id}', score={self.overall_risk_score}, level='{self.risk_level.value}')>"


class RiskAlert(Base):
    """风险告警表"""
    __tablename__ = "risk_alerts"

    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(String(100), unique=True, nullable=False, index=True)
    
    # 告警信息
    alert_type = Column(Enum(RiskType), nullable=False)
    alert_level = Column(Enum(AlertLevel), nullable=False)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    
    # 相关数据
    metric_name = Column(String(100))  # 指标名称
    metric_value = Column(Float)  # 指标值
    threshold_value = Column(Float)  # 阈值
    
    # 来源信息
    source = Column(String(100))  # 告警来源
    unit_id = Column(String(50))  # 相关机组
    
    # 状态
    is_acknowledged = Column(Boolean, default=False)  # 是否已确认
    is_resolved = Column(Boolean, default=False)  # 是否已解决
    acknowledged_by = Column(String(100))  # 确认人
    acknowledged_at = Column(DateTime(timezone=True))  # 确认时间
    resolved_at = Column(DateTime(timezone=True))  # 解决时间
    
    # 处理信息
    resolution_notes = Column(Text)  # 处理说明
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    def __repr__(self):
        return f"<RiskAlert(alert_id='{self.alert_id}', type='{self.alert_type.value}', level='{self.alert_level.value}')>"
