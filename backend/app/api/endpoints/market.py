"""
市场数据 API 端点
"""

from fastapi import APIRouter, Query
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import random
import math

router = APIRouter()

@router.get("/price-history")
async def get_price_history(
    hours: int = Query(24, description="获取过去几小时的价格数据")
):
    """
    获取市场价格历史数据
    """
    try:
        # 生成历史价格数据
        price_data = []
        now = datetime.now()
        
        for i in range(hours):
            timestamp = now - timedelta(hours=hours-i-1)
            # 基于时间生成价格（峰谷电价模拟）
            hour = timestamp.hour
            base_price = 600 + 200 * math.sin((hour - 6) * math.pi / 12)
            price = round(base_price * random.uniform(0.9, 1.1), 2)
            volume = round(1000 + random.uniform(-200, 300), 1)
            
            price_data.append({
                "timestamp": timestamp.isoformat(),
                "price": price,
                "volume": volume
            })
        
        return price_data
        
    except Exception as e:
        return {"error": f"获取价格历史失败: {str(e)}"}

@router.get("/current-price")
async def get_current_price():
    """
    获取当前市场价格
    """
    try:
        now = datetime.now()
        hour = now.hour
        base_price = 600 + 200 * math.sin((hour - 6) * math.pi / 12)
        price = round(base_price * random.uniform(0.95, 1.05), 2)
        
        return {
            "price": price,
            "timestamp": now.isoformat(),
            "change": round(random.uniform(-5, 5), 2),
            "volume": round(1000 + random.uniform(-100, 150), 1)
        }
        
    except Exception as e:
        return {"error": f"获取当前价格失败: {str(e)}"}