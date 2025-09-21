"""
机组状态 API 端点
"""

from fastapi import APIRouter
from typing import List, Dict, Any
from datetime import datetime
import random

router = APIRouter()

@router.get("/status")
async def get_units_status():
    """
    获取机组状态统计
    """
    try:
        # 生成机组状态数据
        statuses = [
            {
                "status": "running",
                "count": random.randint(12, 16),
                "capacity": random.randint(2400, 3200)
            },
            {
                "status": "standby", 
                "count": random.randint(0, 3),
                "capacity": random.randint(0, 600)
            },
            {
                "status": "maintenance",
                "count": random.randint(0, 2),
                "capacity": random.randint(0, 400)
            }
        ]
        
        return statuses
        
    except Exception as e:
        return {"error": f"获取机组状态失败: {str(e)}"}

@router.get("/list")
async def get_units_list():
    """
    获取机组详细列表
    """
    try:
        units = []
        for i in range(1, 16):
            unit_id = f"UNIT{i:03d}"
            status = random.choice(["running", "standby", "maintenance"])
            
            if status == "running":
                output = round(random.uniform(150, 250), 1)
                efficiency = round(random.uniform(0.85, 0.98), 3)
            elif status == "standby":
                output = 0
                efficiency = 0
            else:  # maintenance
                output = 0
                efficiency = 0
                
            units.append({
                "unitId": unit_id,
                "status": status,
                "currentOutput": output,
                "efficiency": efficiency,
                "capacity": 200,
                "timestamp": datetime.now().isoformat()
            })
            
        return units
        
    except Exception as e:
        return {"error": f"获取机组列表失败: {str(e)}"}