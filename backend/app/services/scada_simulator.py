"""
电厂SCADA/DCS系统模拟器
模拟电厂监控与数据采集系统的数据接口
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


class SCADADataType(Enum):
    """SCADA数据类型"""
    REAL_TIME = "real_time"
    HISTORICAL = "historical"
    ALARM = "alarm"
    STATUS = "status"


class EquipmentStatus(Enum):
    """设备状态"""
    RUNNING = "running"
    STOPPED = "stopped"
    MAINTENANCE = "maintenance"
    FAULT = "fault"
    STANDBY = "standby"


@dataclass
class SCADADataPoint:
    """SCADA数据点"""
    tag_name: str
    value: float
    unit: str
    quality: str
    timestamp: datetime
    description: str


@dataclass
class EquipmentInfo:
    """设备信息"""
    equipment_id: str
    equipment_name: str
    equipment_type: str
    status: EquipmentStatus
    location: str
    manufacturer: str
    model: str
    installation_date: datetime


class SCADASimulator:
    """SCADA系统模拟器"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.is_connected = False
        self.equipment_list = self._initialize_equipment()
        self.data_points = self._initialize_data_points()
        
    def _initialize_equipment(self) -> List[EquipmentInfo]:
        """初始化设备列表"""
        equipment = []
        
        # 发电机组
        for i in range(1, 5):
            equipment.append(EquipmentInfo(
                equipment_id=f"GEN_{i:03d}",
                equipment_name=f"发电机组#{i}",
                equipment_type="generator",
                status=random.choice(list(EquipmentStatus)),
                location=f"机组厂房{i}",
                manufacturer="东方电气",
                model="DFG-350MW",
                installation_date=datetime(2020, 1, 1) + timedelta(days=i*30)
            ))
        
        # 变压器
        for i in range(1, 4):
            equipment.append(EquipmentInfo(
                equipment_id=f"TRF_{i:03d}",
                equipment_name=f"主变压器#{i}",
                equipment_type="transformer",
                status=random.choice([EquipmentStatus.RUNNING, EquipmentStatus.STANDBY]),
                location=f"变电站{i}",
                manufacturer="特变电工",
                model="SZ11-240000/220",
                installation_date=datetime(2019, 6, 1) + timedelta(days=i*15)
            ))
        
        # 开关设备
        for i in range(1, 8):
            equipment.append(EquipmentInfo(
                equipment_id=f"SW_{i:03d}",
                equipment_name=f"断路器#{i}",
                equipment_type="switch",
                status=random.choice([EquipmentStatus.RUNNING, EquipmentStatus.STOPPED]),
                location=f"开关站{(i-1)//3 + 1}",
                manufacturer="平高电气",
                model="LW36-252",
                installation_date=datetime(2020, 3, 1) + timedelta(days=i*10)
            ))
        
        return equipment
    
    def _initialize_data_points(self) -> Dict[str, Dict]:
        """初始化数据点配置"""
        return {
            # 发电机组数据点
            "GEN_ACTIVE_POWER": {
                "description": "有功功率",
                "unit": "MW",
                "min_value": 0,
                "max_value": 350,
                "normal_range": (200, 320)
            },
            "GEN_REACTIVE_POWER": {
                "description": "无功功率", 
                "unit": "MVar",
                "min_value": -100,
                "max_value": 150,
                "normal_range": (-50, 100)
            },
            "GEN_VOLTAGE": {
                "description": "发电机电压",
                "unit": "kV",
                "min_value": 18,
                "max_value": 22,
                "normal_range": (19.5, 21.5)
            },
            "GEN_CURRENT": {
                "description": "发电机电流",
                "unit": "A",
                "min_value": 0,
                "max_value": 12000,
                "normal_range": (8000, 11000)
            },
            "GEN_FREQUENCY": {
                "description": "频率",
                "unit": "Hz",
                "min_value": 49.5,
                "max_value": 50.5,
                "normal_range": (49.8, 50.2)
            },
            "GEN_TEMPERATURE": {
                "description": "发电机温度",
                "unit": "°C",
                "min_value": 40,
                "max_value": 120,
                "normal_range": (60, 90)
            },
            # 变压器数据点
            "TRF_LOAD_RATE": {
                "description": "变压器负载率",
                "unit": "%",
                "min_value": 0,
                "max_value": 100,
                "normal_range": (30, 85)
            },
            "TRF_OIL_TEMPERATURE": {
                "description": "变压器油温",
                "unit": "°C",
                "min_value": 20,
                "max_value": 95,
                "normal_range": (40, 75)
            },
            # 开关设备数据点
            "SW_STATUS": {
                "description": "开关状态",
                "unit": "",
                "min_value": 0,
                "max_value": 1,
                "normal_range": (0, 1)
            }
        }
    
    async def connect(self) -> bool:
        """连接SCADA系统"""
        try:
            # 模拟连接过程
            await asyncio.sleep(0.5)
            self.is_connected = True
            self.logger.info("✅ SCADA系统连接成功")
            return True
        except Exception as e:
            self.logger.error(f"❌ SCADA系统连接失败: {e}")
            return False
    
    async def disconnect(self):
        """断开SCADA系统连接"""
        self.is_connected = False
        self.logger.info("🔌 SCADA系统连接已断开")
    
    def get_equipment_list(self) -> List[EquipmentInfo]:
        """获取设备列表"""
        return self.equipment_list
    
    def get_real_time_data(self, equipment_id: str) -> List[SCADADataPoint]:
        """获取设备实时数据"""
        if not self.is_connected:
            raise ConnectionError("SCADA系统未连接")
        
        equipment = next((eq for eq in self.equipment_list if eq.equipment_id == equipment_id), None)
        if not equipment:
            raise ValueError(f"设备 {equipment_id} 不存在")
        
        data_points = []
        current_time = datetime.now()
        
        # 根据设备类型生成相应的数据点
        if equipment.equipment_type == "generator":
            for tag_name, config in self.data_points.items():
                if tag_name.startswith("GEN_"):
                    value = self._generate_realistic_value(config, equipment.status)
                    data_points.append(SCADADataPoint(
                        tag_name=f"{equipment_id}_{tag_name}",
                        value=value,
                        unit=config["unit"],
                        quality="GOOD" if equipment.status == EquipmentStatus.RUNNING else "BAD",
                        timestamp=current_time,
                        description=config["description"]
                    ))
        
        elif equipment.equipment_type == "transformer":
            for tag_name, config in self.data_points.items():
                if tag_name.startswith("TRF_"):
                    value = self._generate_realistic_value(config, equipment.status)
                    data_points.append(SCADADataPoint(
                        tag_name=f"{equipment_id}_{tag_name}",
                        value=value,
                        unit=config["unit"],
                        quality="GOOD" if equipment.status in [EquipmentStatus.RUNNING, EquipmentStatus.STANDBY] else "BAD",
                        timestamp=current_time,
                        description=config["description"]
                    ))
        
        elif equipment.equipment_type == "switch":
            config = self.data_points["SW_STATUS"]
            value = 1 if equipment.status == EquipmentStatus.RUNNING else 0
            data_points.append(SCADADataPoint(
                tag_name=f"{equipment_id}_SW_STATUS",
                value=value,
                unit=config["unit"],
                quality="GOOD",
                timestamp=current_time,
                description=config["description"]
            ))
        
        return data_points
    
    def _generate_realistic_value(self, config: Dict, status: EquipmentStatus) -> float:
        """生成真实的数据值"""
        if status == EquipmentStatus.FAULT:
            # 故障状态下的异常值
            return random.uniform(config["min_value"], config["max_value"])
        elif status == EquipmentStatus.STOPPED:
            # 停机状态下的最小值
            return config["min_value"]
        elif status == EquipmentStatus.MAINTENANCE:
            # 检修状态下的低值
            return random.uniform(config["min_value"], config["normal_range"][0])
        else:
            # 正常运行状态下的正常值
            normal_min, normal_max = config["normal_range"]
            base_value = random.uniform(normal_min, normal_max)
            # 添加小幅波动
            fluctuation = base_value * random.uniform(-0.05, 0.05)
            return round(base_value + fluctuation, 2)
    
    def get_historical_data(self, equipment_id: str, start_time: datetime, end_time: datetime) -> List[SCADADataPoint]:
        """获取历史数据"""
        if not self.is_connected:
            raise ConnectionError("SCADA系统未连接")
        
        equipment = next((eq for eq in self.equipment_list if eq.equipment_id == equipment_id), None)
        if not equipment:
            raise ValueError(f"设备 {equipment_id} 不存在")
        
        data_points = []
        current_time = start_time
        
        # 每5分钟生成一个数据点
        while current_time <= end_time:
            if equipment.equipment_type == "generator":
                # 生成发电机主要参数的历史数据
                for tag_name in ["GEN_ACTIVE_POWER", "GEN_VOLTAGE", "GEN_FREQUENCY"]:
                    config = self.data_points[tag_name]
                    value = self._generate_realistic_value(config, equipment.status)
                    data_points.append(SCADADataPoint(
                        tag_name=f"{equipment_id}_{tag_name}",
                        value=value,
                        unit=config["unit"],
                        quality="GOOD",
                        timestamp=current_time,
                        description=config["description"]
                    ))
            
            current_time += timedelta(minutes=5)
        
        return data_points
    
    def get_alarms(self, equipment_id: Optional[str] = None) -> List[Dict]:
        """获取告警信息"""
        alarms = []
        
        # 模拟生成一些告警
        alarm_types = [
            {"level": "HIGH", "message": "发电机温度过高", "code": "GEN_TEMP_HIGH"},
            {"level": "MEDIUM", "message": "变压器负载率超标", "code": "TRF_OVERLOAD"},
            {"level": "LOW", "message": "开关状态异常", "code": "SW_STATUS_ABNORMAL"},
            {"level": "HIGH", "message": "频率偏差", "code": "FREQ_DEVIATION"},
            {"level": "MEDIUM", "message": "电压波动", "code": "VOLTAGE_FLUCTUATION"}
        ]
        
        for i, alarm_type in enumerate(alarm_types):
            if random.random() < 0.3:  # 30%概率生成告警
                equipment = random.choice(self.equipment_list)
                if equipment_id and equipment.equipment_id != equipment_id:
                    continue
                    
                alarms.append({
                    "alarm_id": f"ALM_{int(time.time())}_{i}",
                    "equipment_id": equipment.equipment_id,
                    "equipment_name": equipment.equipment_name,
                    "alarm_level": alarm_type["level"],
                    "alarm_code": alarm_type["code"],
                    "alarm_message": alarm_type["message"],
                    "occur_time": datetime.now() - timedelta(minutes=random.randint(1, 60)),
                    "status": random.choice(["ACTIVE", "ACKNOWLEDGED", "CLEARED"])
                })
        
        return alarms


# 全局SCADA模拟器实例
scada_simulator = SCADASimulator()
