"""
市场数据模型
"""

from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, Text, Enum
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class UnitType(enum.Enum):
    """机组类型枚举"""
    THERMAL = "thermal"
    HYDRO = "hydro"
    WIND = "wind"
    SOLAR = "solar"
    NUCLEAR = "nuclear"


class UnitStatusEnum(enum.Enum):
    """机组状态枚举"""
    RUNNING = "running"
    STANDBY = "standby"
    MAINTENANCE = "maintenance"
    OFFLINE = "offline"


class MarketData(Base):
    """市场数据表"""
    __tablename__ = "market_data"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    price = Column(Float, nullable=False)  # 电价 (元/MWh)
    volume = Column(Float, nullable=False)  # 交易量 (MW)
    change_rate = Column(Float)  # 涨跌幅
    trend = Column(String(20))  # 趋势: rising, falling, stable
    volatility = Column(String(20))  # 波动性: low, medium, high
    
    # 额外信息
    market_type = Column(String(50))  # 市场类型: day_ahead, real_time, ancillary
    region = Column(String(50))  # 区域
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<MarketData(timestamp='{self.timestamp}', price={self.price}, volume={self.volume})>"


class UnitStatus(Base):
    """机组状态表"""
    __tablename__ = "unit_status"

    id = Column(Integer, primary_key=True, index=True)
    unit_id = Column(String(50), nullable=False, index=True)
    unit_name = Column(String(100))
    unit_type = Column(Enum(UnitType), nullable=False)
    capacity = Column(Float, nullable=False)  # 装机容量 (MW)
    
    # 状态信息
    status = Column(Enum(UnitStatusEnum), nullable=False)
    current_output = Column(Float, default=0.0)  # 当前出力 (MW)
    efficiency = Column(Float)  # 效率
    temperature = Column(Float)  # 温度 (仅火电机组)
    
    # 时间戳
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<UnitStatus(unit_id='{self.unit_id}', status='{self.status.value}', output={self.current_output})>"


class TradingRecord(Base):
    """交易记录表"""
    __tablename__ = "trading_records"

    id = Column(Integer, primary_key=True, index=True)
    trading_id = Column(String(100), unique=True, nullable=False, index=True)
    unit_id = Column(String(50), nullable=False, index=True)
    
    # 交易信息
    trading_date = Column(DateTime(timezone=True), nullable=False, index=True)
    market_type = Column(String(50), nullable=False)  # day_ahead, real_time, ancillary
    quantity = Column(Float, nullable=False)  # 交易量 (MW)
    price = Column(Float, nullable=False)  # 成交价格 (元/MWh)
    revenue = Column(Float, nullable=False)  # 收益 (元)
    
    # 状态
    status = Column(String(20), default="completed")  # completed, pending, cancelled
    
    # 额外信息
    clearing_price = Column(Float)  # 出清价格
    deviation = Column(Float)  # 偏差
    penalty = Column(Float)  # 惩罚费用
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<TradingRecord(trading_id='{self.trading_id}', quantity={self.quantity}, revenue={self.revenue})>"
