"""
结算相关模型
"""

from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, Text, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base


class SettlementRecord(Base):
    """结算记录表"""
    __tablename__ = "settlement_records"

    id = Column(Integer, primary_key=True, index=True)
    settlement_id = Column(String(100), unique=True, nullable=False, index=True)
    
    # 结算周期
    settlement_date = Column(DateTime(timezone=True), nullable=False, index=True)
    period_start = Column(DateTime(timezone=True), nullable=False)
    period_end = Column(DateTime(timezone=True), nullable=False)
    
    # 机组信息
    unit_id = Column(String(50), nullable=False, index=True)
    
    # 结算数据
    total_quantity = Column(Float, nullable=False)  # 总电量 (MWh)
    total_revenue = Column(Float, nullable=False)  # 总收益 (元)
    average_price = Column(Float, nullable=False)  # 平均价格 (元/MWh)
    
    # 偏差和惩罚
    deviation_quantity = Column(Float, default=0.0)  # 偏差电量
    deviation_penalty = Column(Float, default=0.0)  # 偏差惩罚
    
    # 费用明细
    energy_revenue = Column(Float, default=0.0)  # 电能收益
    ancillary_revenue = Column(Float, default=0.0)  # 辅助服务收益
    transmission_cost = Column(Float, default=0.0)  # 输电费用
    other_costs = Column(Float, default=0.0)  # 其他费用
    
    # 净收益
    net_revenue = Column(Float, nullable=False)
    
    # 状态
    status = Column(String(20), default="draft")  # draft, confirmed, paid
    
    # 备注
    notes = Column(Text)
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    def __repr__(self):
        return f"<SettlementRecord(settlement_id='{self.settlement_id}', unit_id='{self.unit_id}', net_revenue={self.net_revenue})>"


class FinancialSummary(Base):
    """财务汇总表"""
    __tablename__ = "financial_summaries"

    id = Column(Integer, primary_key=True, index=True)
    
    # 汇总周期
    summary_date = Column(DateTime(timezone=True), nullable=False, index=True)
    period_type = Column(String(20), nullable=False)  # daily, weekly, monthly, yearly
    period_start = Column(DateTime(timezone=True), nullable=False)
    period_end = Column(DateTime(timezone=True), nullable=False)
    
    # 汇总数据
    total_revenue = Column(Float, nullable=False)  # 总收益
    total_cost = Column(Float, nullable=False)  # 总成本
    net_profit = Column(Float, nullable=False)  # 净利润
    
    # 交易统计
    total_transactions = Column(Integer, default=0)  # 交易笔数
    total_quantity = Column(Float, default=0.0)  # 总交易量
    average_price = Column(Float, default=0.0)  # 平均价格
    
    # 机组统计
    active_units = Column(Integer, default=0)  # 活跃机组数
    total_capacity = Column(Float, default=0.0)  # 总装机容量
    capacity_factor = Column(Float, default=0.0)  # 容量因子
    
    # 风险指标
    risk_score = Column(Float, default=0.0)  # 风险评分
    volatility = Column(Float, default=0.0)  # 收益波动率
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    def __repr__(self):
        return f"<FinancialSummary(date='{self.summary_date}', period='{self.period_type}', profit={self.net_profit})>"
