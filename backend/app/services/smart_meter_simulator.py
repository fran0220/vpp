"""
智能电表数据采集模拟器
模拟DDSY1352-NK等智能电表的数据采集接口
"""

import random
import time
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from dataclasses import dataclass
from enum import Enum
import logging
import asyncio
import json

logger = logging.getLogger(__name__)


class MeterType(Enum):
    """电表类型"""
    DDSY1352_NK = "DDSY1352-NK"  # 单相智能电表
    DTSY1352_NK = "DTSY1352-NK"  # 三相智能电表
    DDSF1352_NK = "DDSF1352-NK"  # 单相复费率电表
    DTSF1352_NK = "DTSF1352-NK"  # 三相复费率电表


class MeterStatus(Enum):
    """电表状态"""
    NORMAL = "normal"
    OFFLINE = "offline"
    ERROR = "error"
    MAINTENANCE = "maintenance"


@dataclass
class MeterInfo:
    """电表信息"""
    meter_id: str
    meter_address: str
    meter_type: MeterType
    manufacturer: str
    model: str
    installation_date: datetime
    location: str
    customer_id: str
    customer_name: str
    status: MeterStatus
    communication_protocol: str  # DL/T645, Modbus等


@dataclass
class MeterReading:
    """电表读数"""
    meter_id: str
    timestamp: datetime
    active_energy_total: float  # 总有功电能
    reactive_energy_total: float  # 总无功电能
    active_power: float  # 瞬时有功功率
    reactive_power: float  # 瞬时无功功率
    voltage_a: float  # A相电压
    voltage_b: Optional[float]  # B相电压（三相表）
    voltage_c: Optional[float]  # C相电压（三相表）
    current_a: float  # A相电流
    current_b: Optional[float]  # B相电流（三相表）
    current_c: Optional[float]  # C相电流（三相表）
    frequency: float  # 频率
    power_factor: float  # 功率因数
    temperature: float  # 电表温度
    signal_strength: int  # 信号强度


@dataclass
class TariffReading:
    """分时电价读数"""
    meter_id: str
    timestamp: datetime
    peak_energy: float  # 峰时电能
    valley_energy: float  # 谷时电能
    flat_energy: float  # 平时电能
    peak_demand: float  # 峰时需量
    valley_demand: float  # 谷时需量
    flat_demand: float  # 平时需量


class SmartMeterSimulator:
    """智能电表模拟器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.is_connected = False
        self.meters = self._initialize_meters()
        self.last_readings = {}
        
    def _initialize_meters(self) -> List[MeterInfo]:
        """初始化电表列表"""
        meters = []
        
        # 生成不同类型的电表
        meter_types = [
            (MeterType.DDSY1352_NK, "单相智能电表"),
            (MeterType.DTSY1352_NK, "三相智能电表"),
            (MeterType.DDSF1352_NK, "单相复费率电表"),
            (MeterType.DTSF1352_NK, "三相复费率电表")
        ]
        
        for i in range(1, 21):  # 生成20个电表
            meter_type, type_desc = random.choice(meter_types)
            
            meters.append(MeterInfo(
                meter_id=f"MTR_{i:04d}",
                meter_address=f"1234567890{i:02d}",
                meter_type=meter_type,
                manufacturer=random.choice(["华立科技", "海兴电力", "威胜集团", "林洋能源"]),
                model=meter_type.value,
                installation_date=datetime(2022, 1, 1) + timedelta(days=i*10),
                location=f"配电房{(i-1)//5 + 1}-{(i-1)%5 + 1}号位",
                customer_id=f"CUST_{i:04d}",
                customer_name=f"用户{i}",
                status=random.choice([MeterStatus.NORMAL, MeterStatus.NORMAL, MeterStatus.NORMAL, MeterStatus.OFFLINE]),
                communication_protocol=random.choice(["DL/T645-2007", "Modbus-RTU", "IEC61850"])
            ))
        
        return meters
    
    async def connect(self) -> bool:
        """连接电表采集系统"""
        try:
            # 模拟连接过程
            await asyncio.sleep(0.3)
            self.is_connected = True
            self.logger.info("✅ 智能电表采集系统连接成功")
            return True
        except Exception as e:
            self.logger.error(f"❌ 智能电表采集系统连接失败: {e}")
            return False
    
    async def disconnect(self):
        """断开连接"""
        self.is_connected = False
        self.logger.info("🔌 智能电表采集系统连接已断开")
    
    def get_meter_list(self) -> List[MeterInfo]:
        """获取电表列表"""
        return self.meters
    
    def get_meter_info(self, meter_id: str) -> Optional[MeterInfo]:
        """获取电表信息"""
        return next((meter for meter in self.meters if meter.meter_id == meter_id), None)
    
    def read_meter_data(self, meter_id: str) -> Optional[MeterReading]:
        """读取电表数据"""
        if not self.is_connected:
            raise ConnectionError("电表采集系统未连接")
        
        meter = self.get_meter_info(meter_id)
        if not meter:
            raise ValueError(f"电表 {meter_id} 不存在")
        
        if meter.status == MeterStatus.OFFLINE:
            return None
        
        # 获取上次读数作为基础
        last_reading = self.last_readings.get(meter_id)
        current_time = datetime.now()
        
        # 生成新的读数
        if meter.meter_type in [MeterType.DDSY1352_NK, MeterType.DDSF1352_NK]:
            # 单相电表
            reading = self._generate_single_phase_reading(meter, last_reading, current_time)
        else:
            # 三相电表
            reading = self._generate_three_phase_reading(meter, last_reading, current_time)
        
        # 保存读数
        self.last_readings[meter_id] = reading
        return reading
    
    def _generate_single_phase_reading(self, meter: MeterInfo, last_reading: Optional[MeterReading], timestamp: datetime) -> MeterReading:
        """生成单相电表读数"""
        # 基础值
        base_voltage = 220.0
        base_current = random.uniform(5, 50)
        base_power = base_voltage * base_current * random.uniform(0.85, 0.95)  # 考虑功率因数
        
        # 如果有上次读数，基于上次读数生成增量
        if last_reading:
            time_diff_hours = (timestamp - last_reading.timestamp).total_seconds() / 3600
            energy_increment = base_power * time_diff_hours / 1000  # kWh
            active_energy_total = last_reading.active_energy_total + energy_increment
        else:
            active_energy_total = random.uniform(1000, 50000)
        
        return MeterReading(
            meter_id=meter.meter_id,
            timestamp=timestamp,
            active_energy_total=round(active_energy_total, 2),
            reactive_energy_total=round(active_energy_total * random.uniform(0.1, 0.3), 2),
            active_power=round(base_power, 2),
            reactive_power=round(base_power * random.uniform(0.1, 0.4), 2),
            voltage_a=round(base_voltage + random.uniform(-5, 5), 1),
            voltage_b=None,
            voltage_c=None,
            current_a=round(base_current + random.uniform(-2, 2), 2),
            current_b=None,
            current_c=None,
            frequency=round(50.0 + random.uniform(-0.2, 0.2), 2),
            power_factor=round(random.uniform(0.85, 0.95), 3),
            temperature=round(random.uniform(15, 45), 1),
            signal_strength=random.randint(70, 100)
        )
    
    def _generate_three_phase_reading(self, meter: MeterInfo, last_reading: Optional[MeterReading], timestamp: datetime) -> MeterReading:
        """生成三相电表读数"""
        # 基础值
        base_voltage = 380.0
        base_current_a = random.uniform(10, 100)
        base_current_b = base_current_a * random.uniform(0.95, 1.05)
        base_current_c = base_current_a * random.uniform(0.95, 1.05)
        
        total_power = base_voltage * (base_current_a + base_current_b + base_current_c) * random.uniform(0.85, 0.95) / 1.732
        
        # 如果有上次读数，基于上次读数生成增量
        if last_reading:
            time_diff_hours = (timestamp - last_reading.timestamp).total_seconds() / 3600
            energy_increment = total_power * time_diff_hours / 1000  # kWh
            active_energy_total = last_reading.active_energy_total + energy_increment
        else:
            active_energy_total = random.uniform(5000, 200000)
        
        return MeterReading(
            meter_id=meter.meter_id,
            timestamp=timestamp,
            active_energy_total=round(active_energy_total, 2),
            reactive_energy_total=round(active_energy_total * random.uniform(0.15, 0.35), 2),
            active_power=round(total_power, 2),
            reactive_power=round(total_power * random.uniform(0.15, 0.45), 2),
            voltage_a=round(220 + random.uniform(-8, 8), 1),
            voltage_b=round(220 + random.uniform(-8, 8), 1),
            voltage_c=round(220 + random.uniform(-8, 8), 1),
            current_a=round(base_current_a + random.uniform(-3, 3), 2),
            current_b=round(base_current_b + random.uniform(-3, 3), 2),
            current_c=round(base_current_c + random.uniform(-3, 3), 2),
            frequency=round(50.0 + random.uniform(-0.2, 0.2), 2),
            power_factor=round(random.uniform(0.85, 0.95), 3),
            temperature=round(random.uniform(15, 45), 1),
            signal_strength=random.randint(70, 100)
        )
    
    def read_tariff_data(self, meter_id: str) -> Optional[TariffReading]:
        """读取分时电价数据"""
        meter = self.get_meter_info(meter_id)
        if not meter or meter.meter_type not in [MeterType.DDSF1352_NK, MeterType.DTSF1352_NK]:
            return None
        
        if meter.status == MeterStatus.OFFLINE:
            return None
        
        # 模拟分时电价数据
        total_energy = random.uniform(1000, 50000)
        peak_ratio = random.uniform(0.3, 0.4)
        valley_ratio = random.uniform(0.2, 0.3)
        flat_ratio = 1 - peak_ratio - valley_ratio
        
        return TariffReading(
            meter_id=meter_id,
            timestamp=datetime.now(),
            peak_energy=round(total_energy * peak_ratio, 2),
            valley_energy=round(total_energy * valley_ratio, 2),
            flat_energy=round(total_energy * flat_ratio, 2),
            peak_demand=round(random.uniform(50, 200), 2),
            valley_demand=round(random.uniform(20, 80), 2),
            flat_demand=round(random.uniform(30, 120), 2)
        )
    
    def get_historical_data(self, meter_id: str, start_time: datetime, end_time: datetime, interval_minutes: int = 15) -> List[MeterReading]:
        """获取历史数据"""
        if not self.is_connected:
            raise ConnectionError("电表采集系统未连接")
        
        meter = self.get_meter_info(meter_id)
        if not meter:
            raise ValueError(f"电表 {meter_id} 不存在")
        
        readings = []
        current_time = start_time
        last_reading = None
        
        while current_time <= end_time:
            if meter.meter_type in [MeterType.DDSY1352_NK, MeterType.DDSF1352_NK]:
                reading = self._generate_single_phase_reading(meter, last_reading, current_time)
            else:
                reading = self._generate_three_phase_reading(meter, last_reading, current_time)
            
            readings.append(reading)
            last_reading = reading
            current_time += timedelta(minutes=interval_minutes)
        
        return readings
    
    def get_meter_status_summary(self) -> Dict[str, Any]:
        """获取电表状态汇总"""
        total_meters = len(self.meters)
        online_meters = len([m for m in self.meters if m.status == MeterStatus.NORMAL])
        offline_meters = len([m for m in self.meters if m.status == MeterStatus.OFFLINE])
        error_meters = len([m for m in self.meters if m.status == MeterStatus.ERROR])
        maintenance_meters = len([m for m in self.meters if m.status == MeterStatus.MAINTENANCE])
        
        return {
            "total_meters": total_meters,
            "online_meters": online_meters,
            "offline_meters": offline_meters,
            "error_meters": error_meters,
            "maintenance_meters": maintenance_meters,
            "online_rate": round(online_meters / total_meters * 100, 2) if total_meters > 0 else 0,
            "last_update": datetime.now().isoformat()
        }


# 全局智能电表模拟器实例
smart_meter_simulator = SmartMeterSimulator()
