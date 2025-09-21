"""
浙江交易中心数据格式标准服务
实现浙江省电力交易中心数据格式规范
"""

from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from dataclasses import dataclass
from enum import Enum
import json
import logging

logger = logging.getLogger(__name__)


class DataGranularity(Enum):
    """数据粒度"""
    MINUTE_1 = "1min"
    MINUTE_5 = "5min"
    MINUTE_15 = "15min"
    MINUTE_30 = "30min"
    HOUR_1 = "1hour"
    DAY_1 = "1day"


class PriceUnit(Enum):
    """价格单位"""
    YUAN_PER_MWH = "元/MWh"
    YUAN_PER_KWH = "元/kWh"
    FEN_PER_KWH = "分/kWh"


class PowerUnit(Enum):
    """功率单位"""
    MW = "MW"
    KW = "kW"
    GW = "GW"


class EnergyUnit(Enum):
    """电量单位"""
    MWH = "MWh"
    KWH = "kWh"
    GWH = "GWh"


@dataclass
class ZhejiangDataHeader:
    """浙江交易中心数据头部"""
    version: str  # 数据版本
    timestamp: str  # 数据时间戳
    source: str  # 数据来源
    data_type: str  # 数据类型
    granularity: str  # 数据粒度
    unit: str  # 数据单位
    total_records: int  # 总记录数


@dataclass
class MarketPriceData:
    """市场电价数据"""
    trading_date: str  # 交易日期 YYYY-MM-DD
    delivery_date: str  # 交割日期 YYYY-MM-DD
    time_period: str  # 时段 HH:MM-HH:MM
    price: float  # 电价 元/MWh
    volume: float  # 成交量 MWh
    market_type: str  # 市场类型 day_ahead/real_time/auxiliary
    price_type: str  # 价格类型 clearing/marginal/average


@dataclass
class GenerationPlanData:
    """发电计划数据"""
    plan_date: str  # 计划日期 YYYY-MM-DD
    unit_code: str  # 机组编码
    unit_name: str  # 机组名称
    time_period: str  # 时段 HH:MM-HH:MM
    planned_output: float  # 计划出力 MW
    declared_price: float  # 申报电价 元/MWh
    plan_type: str  # 计划类型 day_ahead/real_time/backup


@dataclass
class LoadForecastData:
    """负荷预测数据"""
    forecast_date: str  # 预测日期 YYYY-MM-DD
    forecast_time: str  # 预测时间 YYYY-MM-DD HH:MM:SS
    time_period: str  # 时段 HH:MM-HH:MM
    forecast_load: float  # 预测负荷 MW
    confidence_level: float  # 置信度 0-1
    forecast_type: str  # 预测类型 short_term/medium_term/long_term


class ZhejiangDataFormatService:
    """浙江交易中心数据格式服务"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self._init_format_templates()
    
    def _init_format_templates(self):
        """初始化格式模板"""
        # 标准时间格式
        self.time_formats = {
            "date": "%Y-%m-%d",
            "datetime": "%Y-%m-%d %H:%M:%S",
            "time": "%H:%M",
            "period": "%H:%M-%H:%M"
        }
        
        # 数据精度要求
        self.precision_rules = {
            "price": 2,  # 价格保留2位小数
            "power": 2,  # 功率保留2位小数
            "energy": 3,  # 电量保留3位小数
            "percentage": 4  # 百分比保留4位小数
        }
        
        # 必填字段定义
        self.required_fields = {
            "market_price": ["trading_date", "delivery_date", "time_period", "price", "volume"],
            "generation_plan": ["plan_date", "unit_code", "time_period", "planned_output"],
            "load_forecast": ["forecast_date", "time_period", "forecast_load"]
        }
    
    def format_market_price_data(self, data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """格式化市场电价数据"""
        try:
            formatted_records = []
            
            for record in data:
                # 验证必填字段
                self._validate_required_fields(record, "market_price")
                
                # 格式化数据
                formatted_record = MarketPriceData(
                    trading_date=self._format_date(record["trading_date"]),
                    delivery_date=self._format_date(record["delivery_date"]),
                    time_period=self._format_time_period(record["time_period"]),
                    price=self._format_price(record["price"]),
                    volume=self._format_energy(record["volume"]),
                    market_type=record.get("market_type", "day_ahead"),
                    price_type=record.get("price_type", "clearing")
                )
                
                formatted_records.append(formatted_record.__dict__)
            
            # 生成数据头部
            header = ZhejiangDataHeader(
                version="1.0",
                timestamp=datetime.now().strftime(self.time_formats["datetime"]),
                source="浙江省电力交易中心",
                data_type="market_price",
                granularity=DataGranularity.MINUTE_15.value,
                unit=PriceUnit.YUAN_PER_MWH.value,
                total_records=len(formatted_records)
            )
            
            return {
                "header": header.__dict__,
                "data": formatted_records
            }
            
        except Exception as e:
            self.logger.error(f"格式化市场电价数据失败: {str(e)}")
            raise
    
    def format_generation_plan_data(self, data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """格式化发电计划数据"""
        try:
            formatted_records = []
            
            for record in data:
                # 验证必填字段
                self._validate_required_fields(record, "generation_plan")
                
                # 格式化数据
                formatted_record = GenerationPlanData(
                    plan_date=self._format_date(record["plan_date"]),
                    unit_code=str(record["unit_code"]),
                    unit_name=record.get("unit_name", ""),
                    time_period=self._format_time_period(record["time_period"]),
                    planned_output=self._format_power(record["planned_output"]),
                    declared_price=self._format_price(record.get("declared_price", 0.0)),
                    plan_type=record.get("plan_type", "day_ahead")
                )
                
                formatted_records.append(formatted_record.__dict__)
            
            # 生成数据头部
            header = ZhejiangDataHeader(
                version="1.0",
                timestamp=datetime.now().strftime(self.time_formats["datetime"]),
                source="浙江省电力交易中心",
                data_type="generation_plan",
                granularity=DataGranularity.MINUTE_15.value,
                unit=PowerUnit.MW.value,
                total_records=len(formatted_records)
            )
            
            return {
                "header": header.__dict__,
                "data": formatted_records
            }
            
        except Exception as e:
            self.logger.error(f"格式化发电计划数据失败: {str(e)}")
            raise
    
    def format_load_forecast_data(self, data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """格式化负荷预测数据"""
        try:
            formatted_records = []
            
            for record in data:
                # 验证必填字段
                self._validate_required_fields(record, "load_forecast")
                
                # 格式化数据
                formatted_record = LoadForecastData(
                    forecast_date=self._format_date(record["forecast_date"]),
                    forecast_time=self._format_datetime(record.get("forecast_time", datetime.now())),
                    time_period=self._format_time_period(record["time_period"]),
                    forecast_load=self._format_power(record["forecast_load"]),
                    confidence_level=self._format_percentage(record.get("confidence_level", 0.95)),
                    forecast_type=record.get("forecast_type", "short_term")
                )
                
                formatted_records.append(formatted_record.__dict__)
            
            # 生成数据头部
            header = ZhejiangDataHeader(
                version="1.0",
                timestamp=datetime.now().strftime(self.time_formats["datetime"]),
                source="浙江省电力交易中心",
                data_type="load_forecast",
                granularity=DataGranularity.MINUTE_15.value,
                unit=PowerUnit.MW.value,
                total_records=len(formatted_records)
            )
            
            return {
                "header": header.__dict__,
                "data": formatted_records
            }
            
        except Exception as e:
            self.logger.error(f"格式化负荷预测数据失败: {str(e)}")
            raise
    
    def generate_15min_time_periods(self, date: str) -> List[str]:
        """生成15分钟粒度的时段列表"""
        try:
            periods = []
            base_date = datetime.strptime(date, "%Y-%m-%d")
            
            for hour in range(24):
                for minute in [0, 15, 30, 45]:
                    start_time = base_date.replace(hour=hour, minute=minute)
                    end_time = start_time + timedelta(minutes=15)
                    
                    period = f"{start_time.strftime('%H:%M')}-{end_time.strftime('%H:%M')}"
                    periods.append(period)
            
            return periods
            
        except Exception as e:
            self.logger.error(f"生成15分钟时段失败: {str(e)}")
            raise
    
    def validate_data_format(self, data: Dict[str, Any], data_type: str) -> tuple[bool, str]:
        """验证数据格式"""
        try:
            # 检查数据结构
            if "header" not in data or "data" not in data:
                return False, "数据结构不完整，缺少header或data字段"
            
            header = data["header"]
            records = data["data"]
            
            # 验证头部信息
            required_header_fields = ["version", "timestamp", "source", "data_type", "granularity", "unit", "total_records"]
            for field in required_header_fields:
                if field not in header:
                    return False, f"头部缺少必填字段: {field}"
            
            # 验证记录数量
            if header["total_records"] != len(records):
                return False, f"头部记录数({header['total_records']})与实际记录数({len(records)})不匹配"
            
            # 验证数据类型
            if header["data_type"] != data_type:
                return False, f"数据类型不匹配，期望: {data_type}，实际: {header['data_type']}"
            
            # 验证记录格式
            if records:
                required_fields = self.required_fields.get(data_type, [])
                for i, record in enumerate(records):
                    for field in required_fields:
                        if field not in record:
                            return False, f"第{i+1}条记录缺少必填字段: {field}"
            
            return True, "数据格式验证通过"
            
        except Exception as e:
            return False, f"验证过程出错: {str(e)}"
    
    def _validate_required_fields(self, record: Dict[str, Any], data_type: str):
        """验证必填字段"""
        required_fields = self.required_fields.get(data_type, [])
        for field in required_fields:
            if field not in record or record[field] is None:
                raise ValueError(f"缺少必填字段: {field}")
    
    def _format_date(self, date_value: Any) -> str:
        """格式化日期"""
        if isinstance(date_value, str):
            # 尝试解析不同格式的日期字符串
            for fmt in ["%Y-%m-%d", "%Y/%m/%d", "%Y%m%d"]:
                try:
                    dt = datetime.strptime(date_value, fmt)
                    return dt.strftime(self.time_formats["date"])
                except ValueError:
                    continue
            raise ValueError(f"无法解析日期格式: {date_value}")
        elif isinstance(date_value, datetime):
            return date_value.strftime(self.time_formats["date"])
        else:
            raise ValueError(f"不支持的日期类型: {type(date_value)}")
    
    def _format_datetime(self, datetime_value: Any) -> str:
        """格式化日期时间"""
        if isinstance(datetime_value, str):
            # 尝试解析不同格式的日期时间字符串
            for fmt in ["%Y-%m-%d %H:%M:%S", "%Y/%m/%d %H:%M:%S", "%Y%m%d %H%M%S"]:
                try:
                    dt = datetime.strptime(datetime_value, fmt)
                    return dt.strftime(self.time_formats["datetime"])
                except ValueError:
                    continue
            raise ValueError(f"无法解析日期时间格式: {datetime_value}")
        elif isinstance(datetime_value, datetime):
            return datetime_value.strftime(self.time_formats["datetime"])
        else:
            raise ValueError(f"不支持的日期时间类型: {type(datetime_value)}")
    
    def _format_time_period(self, period_value: Any) -> str:
        """格式化时段"""
        if isinstance(period_value, str):
            # 验证时段格式 HH:MM-HH:MM
            if "-" in period_value:
                parts = period_value.split("-")
                if len(parts) == 2:
                    start_time, end_time = parts
                    # 验证时间格式
                    try:
                        datetime.strptime(start_time.strip(), "%H:%M")
                        datetime.strptime(end_time.strip(), "%H:%M")
                        return f"{start_time.strip()}-{end_time.strip()}"
                    except ValueError:
                        pass
            raise ValueError(f"无效的时段格式: {period_value}")
        else:
            raise ValueError(f"不支持的时段类型: {type(period_value)}")
    
    def _format_price(self, price_value: Any) -> float:
        """格式化价格"""
        try:
            price = float(price_value)
            return round(price, self.precision_rules["price"])
        except (ValueError, TypeError):
            raise ValueError(f"无效的价格值: {price_value}")
    
    def _format_power(self, power_value: Any) -> float:
        """格式化功率"""
        try:
            power = float(power_value)
            return round(power, self.precision_rules["power"])
        except (ValueError, TypeError):
            raise ValueError(f"无效的功率值: {power_value}")
    
    def _format_energy(self, energy_value: Any) -> float:
        """格式化电量"""
        try:
            energy = float(energy_value)
            return round(energy, self.precision_rules["energy"])
        except (ValueError, TypeError):
            raise ValueError(f"无效的电量值: {energy_value}")
    
    def _format_percentage(self, percentage_value: Any) -> float:
        """格式化百分比"""
        try:
            percentage = float(percentage_value)
            if percentage > 1:
                percentage = percentage / 100  # 转换为0-1范围
            return round(percentage, self.precision_rules["percentage"])
        except (ValueError, TypeError):
            raise ValueError(f"无效的百分比值: {percentage_value}")


# 全局浙江数据格式服务实例
zhejiang_data_format_service = ZhejiangDataFormatService()
