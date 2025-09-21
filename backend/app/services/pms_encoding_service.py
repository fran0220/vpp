"""
国网PMS设备编码规则服务
实现国家电网PMS系统设备编码标准
"""

import re
from typing import Dict, List, Optional, Tuple, Any
from dataclasses import dataclass
from enum import Enum
import logging

logger = logging.getLogger(__name__)


class VoltageLevel(Enum):
    """电压等级"""
    KV_1000 = "1000kV"
    KV_800 = "800kV"
    KV_750 = "750kV"
    KV_500 = "500kV"
    KV_330 = "330kV"
    KV_220 = "220kV"
    KV_110 = "110kV"
    KV_66 = "66kV"
    KV_35 = "35kV"
    KV_20 = "20kV"
    KV_10 = "10kV"
    KV_6 = "6kV"
    KV_0_4 = "0.4kV"


class EquipmentType(Enum):
    """设备类型"""
    TRANSFORMER = "变压器"
    GENERATOR = "发电机"
    MOTOR = "电动机"
    REACTOR = "电抗器"
    CAPACITOR = "电容器"
    SWITCH = "开关"
    DISCONNECTOR = "隔离开关"
    BREAKER = "断路器"
    BUSBAR = "母线"
    LINE = "线路"
    CABLE = "电缆"
    ARRESTER = "避雷器"
    CT = "电流互感器"
    PT = "电压互感器"


@dataclass
class PMSEquipmentCode:
    """PMS设备编码结构"""
    region_code: str  # 地区代码 (2位)
    company_code: str  # 公司代码 (2位)
    station_code: str  # 厂站代码 (4位)
    voltage_code: str  # 电压等级代码 (2位)
    equipment_type_code: str  # 设备类型代码 (2位)
    sequence_number: str  # 设备序号 (3位)
    
    @property
    def full_code(self) -> str:
        """完整编码"""
        return f"{self.region_code}{self.company_code}{self.station_code}{self.voltage_code}{self.equipment_type_code}{self.sequence_number}"


class PMSEncodingService:
    """PMS设备编码服务"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self._init_code_mappings()
    
    def _init_code_mappings(self):
        """初始化编码映射表"""
        # 地区代码映射 (浙江省)
        self.region_codes = {
            "浙江": "33",
            "杭州": "01",
            "宁波": "02", 
            "温州": "03",
            "嘉兴": "04",
            "湖州": "05",
            "绍兴": "06",
            "金华": "07",
            "衢州": "08",
            "舟山": "09",
            "台州": "10",
            "丽水": "11"
        }
        
        # 公司代码映射
        self.company_codes = {
            "国网浙江省电力有限公司": "01",
            "浙江省电力公司": "01",
            "杭州供电公司": "02",
            "宁波供电公司": "03",
            "温州供电公司": "04",
            "嘉兴供电公司": "05",
            "湖州供电公司": "06",
            "绍兴供电公司": "07",
            "金华供电公司": "08",
            "衢州供电公司": "09",
            "舟山供电公司": "10",
            "台州供电公司": "11",
            "丽水供电公司": "12"
        }
        
        # 电压等级代码映射
        self.voltage_codes = {
            VoltageLevel.KV_1000: "10",
            VoltageLevel.KV_800: "09",
            VoltageLevel.KV_750: "08",
            VoltageLevel.KV_500: "07",
            VoltageLevel.KV_330: "06",
            VoltageLevel.KV_220: "05",
            VoltageLevel.KV_110: "04",
            VoltageLevel.KV_66: "03",
            VoltageLevel.KV_35: "02",
            VoltageLevel.KV_20: "01",
            VoltageLevel.KV_10: "01",
            VoltageLevel.KV_6: "01",
            VoltageLevel.KV_0_4: "01"
        }
        
        # 设备类型代码映射
        self.equipment_type_codes = {
            EquipmentType.TRANSFORMER: "01",
            EquipmentType.GENERATOR: "02",
            EquipmentType.MOTOR: "03",
            EquipmentType.REACTOR: "04",
            EquipmentType.CAPACITOR: "05",
            EquipmentType.SWITCH: "06",
            EquipmentType.DISCONNECTOR: "07",
            EquipmentType.BREAKER: "08",
            EquipmentType.BUSBAR: "09",
            EquipmentType.LINE: "10",
            EquipmentType.CABLE: "11",
            EquipmentType.ARRESTER: "12",
            EquipmentType.CT: "13",
            EquipmentType.PT: "14"
        }
    
    def generate_equipment_code(self, 
                               region: str,
                               company: str,
                               station_name: str,
                               voltage_level: VoltageLevel,
                               equipment_type: EquipmentType,
                               sequence: int = 1) -> PMSEquipmentCode:
        """生成设备编码"""
        try:
            # 获取地区代码
            region_code = self.region_codes.get(region)
            if not region_code:
                raise ValueError(f"未找到地区 '{region}' 的编码")
            
            # 获取公司代码
            company_code = self.company_codes.get(company)
            if not company_code:
                raise ValueError(f"未找到公司 '{company}' 的编码")
            
            # 生成厂站代码 (取站名前4个字符的拼音首字母或数字)
            station_code = self._generate_station_code(station_name)
            
            # 获取电压等级代码
            voltage_code = self.voltage_codes.get(voltage_level)
            if not voltage_code:
                raise ValueError(f"未找到电压等级 '{voltage_level}' 的编码")
            
            # 获取设备类型代码
            equipment_type_code = self.equipment_type_codes.get(equipment_type)
            if not equipment_type_code:
                raise ValueError(f"未找到设备类型 '{equipment_type}' 的编码")
            
            # 生成序号 (3位数字，不足补0)
            sequence_number = f"{sequence:03d}"
            
            return PMSEquipmentCode(
                region_code=region_code,
                company_code=company_code,
                station_code=station_code,
                voltage_code=voltage_code,
                equipment_type_code=equipment_type_code,
                sequence_number=sequence_number
            )
            
        except Exception as e:
            self.logger.error(f"生成设备编码失败: {str(e)}")
            raise
    
    def _generate_station_code(self, station_name: str) -> str:
        """生成厂站代码"""
        try:
            # 简化实现：取站名的数字和字母，不足4位用0补齐
            code_chars = []
            for char in station_name:
                if char.isalnum():
                    code_chars.append(char)
                if len(code_chars) >= 4:
                    break
            
            # 如果不足4位，用数字补齐
            while len(code_chars) < 4:
                code_chars.append('0')
            
            return ''.join(code_chars[:4]).upper()
            
        except Exception as e:
            self.logger.error(f"生成厂站代码失败: {str(e)}")
            return "0000"
    
    def parse_equipment_code(self, code: str) -> Optional[Dict[str, str]]:
        """解析设备编码"""
        try:
            if len(code) != 15:
                raise ValueError(f"设备编码长度应为15位，实际为{len(code)}位")
            
            # 解析各部分
            region_code = code[0:2]
            company_code = code[2:4]
            station_code = code[4:8]
            voltage_code = code[8:10]
            equipment_type_code = code[10:12]
            sequence_number = code[12:15]
            
            # 反向查找对应的名称
            region_name = self._reverse_lookup(self.region_codes, region_code)
            company_name = self._reverse_lookup(self.company_codes, company_code)
            voltage_level = self._reverse_lookup(self.voltage_codes, voltage_code)
            equipment_type = self._reverse_lookup(self.equipment_type_codes, equipment_type_code)
            
            return {
                "region_code": region_code,
                "region_name": region_name,
                "company_code": company_code,
                "company_name": company_name,
                "station_code": station_code,
                "voltage_code": voltage_code,
                "voltage_level": voltage_level,
                "equipment_type_code": equipment_type_code,
                "equipment_type": equipment_type,
                "sequence_number": sequence_number,
                "sequence": int(sequence_number)
            }
            
        except Exception as e:
            self.logger.error(f"解析设备编码失败: {str(e)}")
            return None
    
    def _reverse_lookup(self, mapping: Dict, code: str) -> Optional[str]:
        """反向查找映射表"""
        for key, value in mapping.items():
            if value == code:
                if hasattr(key, 'value'):
                    return key.value
                return str(key)
        return None
    
    def validate_equipment_code(self, code: str) -> Tuple[bool, str]:
        """验证设备编码"""
        try:
            # 基本格式检查
            if not code:
                return False, "设备编码不能为空"
            
            if len(code) != 15:
                return False, f"设备编码长度应为15位，实际为{len(code)}位"
            
            if not code.isalnum():
                return False, "设备编码只能包含字母和数字"
            
            # 解析编码
            parsed = self.parse_equipment_code(code)
            if not parsed:
                return False, "设备编码格式不正确"
            
            # 检查各部分是否有效
            if not parsed["region_name"]:
                return False, f"无效的地区代码: {parsed['region_code']}"
            
            if not parsed["company_name"]:
                return False, f"无效的公司代码: {parsed['company_code']}"
            
            if not parsed["voltage_level"]:
                return False, f"无效的电压等级代码: {parsed['voltage_code']}"
            
            if not parsed["equipment_type"]:
                return False, f"无效的设备类型代码: {parsed['equipment_type_code']}"
            
            return True, "设备编码验证通过"
            
        except Exception as e:
            return False, f"验证过程出错: {str(e)}"
    
    def get_equipment_hierarchy(self, code: str) -> Optional[Dict[str, Any]]:
        """获取设备层级结构"""
        try:
            parsed = self.parse_equipment_code(code)
            if not parsed:
                return None
            
            return {
                "level_1": {
                    "code": parsed["region_code"],
                    "name": parsed["region_name"],
                    "type": "地区"
                },
                "level_2": {
                    "code": parsed["company_code"],
                    "name": parsed["company_name"],
                    "type": "公司"
                },
                "level_3": {
                    "code": parsed["station_code"],
                    "name": f"厂站{parsed['station_code']}",
                    "type": "厂站"
                },
                "level_4": {
                    "code": parsed["voltage_code"],
                    "name": parsed["voltage_level"],
                    "type": "电压等级"
                },
                "level_5": {
                    "code": parsed["equipment_type_code"],
                    "name": parsed["equipment_type"],
                    "type": "设备类型"
                },
                "level_6": {
                    "code": parsed["sequence_number"],
                    "name": f"设备{parsed['sequence']}",
                    "type": "设备序号"
                }
            }
            
        except Exception as e:
            self.logger.error(f"获取设备层级结构失败: {str(e)}")
            return None
    
    def generate_batch_codes(self, base_info: Dict[str, Any], count: int) -> List[PMSEquipmentCode]:
        """批量生成设备编码"""
        try:
            codes = []
            for i in range(1, count + 1):
                code = self.generate_equipment_code(
                    region=base_info["region"],
                    company=base_info["company"],
                    station_name=base_info["station_name"],
                    voltage_level=VoltageLevel(base_info["voltage_level"]),
                    equipment_type=EquipmentType(base_info["equipment_type"]),
                    sequence=i
                )
                codes.append(code)
            
            return codes
            
        except Exception as e:
            self.logger.error(f"批量生成设备编码失败: {str(e)}")
            raise


# 全局PMS编码服务实例
pms_encoding_service = PMSEncodingService()
