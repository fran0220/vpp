"""
报价相关模型
"""

from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, Text, Enum, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class StrategyType(enum.Enum):
    """策略类型枚举"""
    FIXED_PRICE = "fixed_price"
    DYNAMIC_PRICING = "dynamic_pricing"
    MARKET_FOLLOWING = "market_following"
    COST_PLUS = "cost_plus"


class BiddingTemplate(Base):
    """报价模板表"""
    __tablename__ = "bidding_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text)
    strategy_type = Column(Enum(StrategyType), nullable=False)
    
    # 模板配置 (JSON)
    config = Column(Text, nullable=False)  # JSON string
    
    # 状态
    is_active = Column(Boolean, default=True)
    is_default = Column(Boolean, default=False)
    
    # 创建者
    created_by = Column(Integer, ForeignKey("users.id"))
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    def __repr__(self):
        return f"<BiddingTemplate(id={self.id}, name='{self.name}', type='{self.strategy_type.value}')>"


class BiddingStrategy(Base):
    """报价策略表"""
    __tablename__ = "bidding_strategies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    unit_id = Column(String(50), nullable=False, index=True)
    template_id = Column(Integer, ForeignKey("bidding_templates.id"))
    
    # 策略参数
    strategy_type = Column(Enum(StrategyType), nullable=False)
    parameters = Column(Text, nullable=False)  # JSON string
    
    # 时间范围
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=False)
    
    # 状态
    is_active = Column(Boolean, default=True)
    
    # 创建者
    created_by = Column(Integer, ForeignKey("users.id"))
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # 关系
    template = relationship("BiddingTemplate", backref="strategies")

    def __repr__(self):
        return f"<BiddingStrategy(id={self.id}, name='{self.name}', unit_id='{self.unit_id}')>"


class BiddingHistory(Base):
    """报价历史表"""
    __tablename__ = "bidding_history"

    id = Column(Integer, primary_key=True, index=True)
    strategy_id = Column(Integer, ForeignKey("bidding_strategies.id"), nullable=False)
    unit_id = Column(String(50), nullable=False, index=True)
    
    # 报价信息
    bidding_date = Column(DateTime(timezone=True), nullable=False, index=True)
    market_type = Column(String(50), nullable=False)
    time_period = Column(String(20))  # 时段，如 "09:00-10:00"
    
    # 报价数据
    quantity = Column(Float, nullable=False)  # 报价电量 (MW)
    price = Column(Float, nullable=False)  # 报价价格 (元/MWh)
    
    # 结果
    cleared_quantity = Column(Float, default=0.0)  # 中标电量
    clearing_price = Column(Float)  # 出清价格
    revenue = Column(Float, default=0.0)  # 收益
    
    # 状态
    status = Column(String(20), default="submitted")  # submitted, cleared, rejected
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 关系
    strategy = relationship("BiddingStrategy", backref="history")

    def __repr__(self):
        return f"<BiddingHistory(id={self.id}, unit_id='{self.unit_id}', quantity={self.quantity}, price={self.price})>"
