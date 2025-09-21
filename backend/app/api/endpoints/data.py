"""
浙江省电力交易辅助系统 - 数据管理 API 端点
"""

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import random
import math
import uuid

router = APIRouter()

@router.get("/market-prices")
async def get_market_prices(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    granularity: str = "hourly"  # hourly | daily | monthly
):
    """
    获取市场电价数据
    
    Args:
        start_date: 开始日期 (YYYY-MM-DD)
        end_date: 结束日期 (YYYY-MM-DD)
        granularity: 数据粒度
    """
    try:
        # 设置默认日期范围
        if not end_date:
            end_date = datetime.now().strftime("%Y-%m-%d")
        if not start_date:
            start = datetime.strptime(end_date, "%Y-%m-%d") - timedelta(days=7)
            start_date = start.strftime("%Y-%m-%d")
        
        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d")
        
        # 生成价格数据
        price_data = []
        current = start
        
        while current <= end:
            if granularity == "hourly":
                for hour in range(24):
                    timestamp = current.replace(hour=hour)
                    # 基于时间生成价格（峰谷电价模拟）
                    base_price = 500 + 200 * math.sin((hour - 6) * math.pi / 12)
                    price = round(base_price * random.uniform(0.9, 1.1), 2)
                    
                    price_data.append({
                        "timestamp": timestamp.isoformat(),
                        "price": price,
                        "volume": round(random.uniform(800, 1500), 1),
                        "type": "实时电价" if hour % 4 == 0 else "日前电价"
                    })
                current += timedelta(days=1)
            elif granularity == "daily":
                # 日均价格
                avg_price = round(500 + random.uniform(-50, 100), 2)
                price_data.append({
                    "date": current.strftime("%Y-%m-%d"),
                    "avgPrice": avg_price,
                    "maxPrice": round(avg_price * random.uniform(1.1, 1.3), 2),
                    "minPrice": round(avg_price * random.uniform(0.7, 0.9), 2),
                    "volume": round(random.uniform(15000, 25000), 1)
                })
                current += timedelta(days=1)
            else:  # monthly
                # 月均价格
                avg_price = round(500 + random.uniform(-30, 80), 2)
                price_data.append({
                    "month": current.strftime("%Y-%m"),
                    "avgPrice": avg_price,
                    "maxPrice": round(avg_price * 1.2, 2),
                    "minPrice": round(avg_price * 0.8, 2),
                    "totalVolume": round(random.uniform(400000, 600000), 1)
                })
                # 移动到下个月
                if current.month == 12:
                    current = current.replace(year=current.year + 1, month=1)
                else:
                    current = current.replace(month=current.month + 1)
        
        return {
            "data": price_data,
            "period": {
                "startDate": start_date,
                "endDate": end_date,
                "granularity": granularity
            },
            "statistics": {
                "count": len(price_data),
                "avgPrice": round(sum(d.get("price", d.get("avgPrice", 0)) for d in price_data) / len(price_data), 2) if price_data else 0,
                "maxPrice": max(d.get("price", d.get("maxPrice", 0)) for d in price_data) if price_data else 0,
                "minPrice": min(d.get("price", d.get("minPrice", 0)) for d in price_data) if price_data else 0
            }
        }
        
    except ValueError:
        raise HTTPException(status_code=400, detail="日期格式错误，请使用 YYYY-MM-DD 格式")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取市场价格数据失败: {str(e)}")

@router.get("/units")
async def get_units(
    status: Optional[str] = None,  # running | standby | maintenance
    unit_type: Optional[str] = None  # thermal | hydro | wind | solar
):
    """
    获取机组信息
    
    Args:
        status: 机组状态筛选
        unit_type: 机组类型筛选
    """
    try:
        units = []
        unit_types = ["thermal", "hydro", "wind", "solar"]
        statuses = ["running", "standby", "maintenance"]
        
        for i in range(1, 11):  # 生成10个机组
            unit_type_val = unit_type or random.choice(unit_types)
            status_val = status or random.choice(statuses)
            
            # 根据机组类型设置容量范围
            capacity_ranges = {
                "thermal": (300, 1000),
                "hydro": (100, 500),
                "wind": (50, 200),
                "solar": (20, 100)
            }
            
            capacity = round(random.uniform(*capacity_ranges[unit_type_val]), 1)
            current_output = 0 if status_val == "maintenance" else round(capacity * random.uniform(0.6, 0.95), 1)
            
            unit = {
                "unitId": f"UNIT-{i:03d}",
                "name": f"{unit_type_val.title()} Unit {i}",
                "type": unit_type_val,
                "status": status_val,
                "capacity": capacity,  # MW
                "currentOutput": current_output,
                "efficiency": round(random.uniform(0.85, 0.95), 3),
                "location": f"浙江省-{random.choice(['杭州', '宁波', '温州', '嘉兴', '湖州'])}",
                "commissionDate": f"20{random.randint(10, 23)}-{random.randint(1, 12):02d}-{random.randint(1, 28):02d}",
                "costCurve": [
                    {"power": capacity * 0.3, "price": round(random.uniform(400, 450), 2)},
                    {"power": capacity * 0.6, "price": round(random.uniform(450, 500), 2)},
                    {"power": capacity * 1.0, "price": round(random.uniform(500, 550), 2)}
                ],
                "maintenanceSchedule": {
                    "nextMaintenance": (datetime.now() + timedelta(days=random.randint(30, 365))).strftime("%Y-%m-%d"),
                    "lastMaintenance": (datetime.now() - timedelta(days=random.randint(30, 180))).strftime("%Y-%m-%d")
                }
            }
            units.append(unit)
        
        return {
            "data": units,
            "summary": {
                "totalUnits": len(units),
                "totalCapacity": round(sum(u["capacity"] for u in units), 1),
                "currentOutput": round(sum(u["currentOutput"] for u in units), 1),
                "avgEfficiency": round(sum(u["efficiency"] for u in units) / len(units), 3),
                "statusDistribution": {
                    status: len([u for u in units if u["status"] == status])
                    for status in statuses
                },
                "typeDistribution": {
                    utype: len([u for u in units if u["type"] == utype])
                    for utype in unit_types
                }
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取机组信息失败: {str(e)}")

@router.get("/units/{unit_id}")
async def get_unit_detail(unit_id: str):
    """
    获取机组详细信息
    
    Args:
        unit_id: 机组ID
    """
    try:
        # 生成详细机组信息
        unit_types = ["thermal", "hydro", "wind", "solar"]
        statuses = ["running", "standby", "maintenance"]
        
        unit_type = random.choice(unit_types)
        status = random.choice(statuses)
        
        capacity_ranges = {
            "thermal": (300, 1000),
            "hydro": (100, 500), 
            "wind": (50, 200),
            "solar": (20, 100)
        }
        
        capacity = round(random.uniform(*capacity_ranges[unit_type]), 1)
        current_output = 0 if status == "maintenance" else round(capacity * random.uniform(0.6, 0.95), 1)
        
        # 生成历史运行数据
        history_data = []
        for i in range(24):  # 最近24小时
            timestamp = datetime.now() - timedelta(hours=23-i)
            output = 0 if status == "maintenance" else round(capacity * random.uniform(0.5, 0.9), 1)
            history_data.append({
                "timestamp": timestamp.isoformat(),
                "output": output,
                "efficiency": round(random.uniform(0.85, 0.95), 3),
                "temperature": round(random.uniform(60, 90), 1) if unit_type == "thermal" else None
            })
        
        unit_detail = {
            "unitId": unit_id,
            "name": f"{unit_type.title()} Unit",
            "type": unit_type,
            "status": status,
            "capacity": capacity,
            "currentOutput": current_output,
            "efficiency": round(random.uniform(0.85, 0.95), 3),
            "location": {
                "province": "浙江省",
                "city": random.choice(["杭州", "宁波", "温州", "嘉兴", "湖州"]),
                "coordinates": {
                    "latitude": round(random.uniform(27.5, 31.5), 6),
                    "longitude": round(random.uniform(118.5, 122.5), 6)
                }
            },
            "specifications": {
                "manufacturer": random.choice(["东方电气", "哈尔滨电气", "上海电气"]),
                "model": f"Model-{random.randint(100, 999)}",
                "commissionDate": f"20{random.randint(10, 23)}-{random.randint(1, 12):02d}-{random.randint(1, 28):02d}",
                "designLife": random.randint(25, 40),
                "fuelType": "煤炭" if unit_type == "thermal" else "可再生能源"
            },
            "costCurve": [
                {"power": capacity * 0.2, "price": round(random.uniform(380, 420), 2)},
                {"power": capacity * 0.4, "price": round(random.uniform(420, 460), 2)},
                {"power": capacity * 0.6, "price": round(random.uniform(460, 500), 2)},
                {"power": capacity * 0.8, "price": round(random.uniform(500, 540), 2)},
                {"power": capacity * 1.0, "price": round(random.uniform(540, 580), 2)}
            ],
            "maintenance": {
                "nextScheduled": (datetime.now() + timedelta(days=random.randint(30, 365))).strftime("%Y-%m-%d"),
                "lastCompleted": (datetime.now() - timedelta(days=random.randint(30, 180))).strftime("%Y-%m-%d"),
                "maintenanceHours": random.randint(8000, 12000),
                "reliability": round(random.uniform(0.92, 0.98), 3)
            },
            "performance": {
                "availabilityFactor": round(random.uniform(0.85, 0.95), 3),
                "capacityFactor": round(random.uniform(0.6, 0.8), 3),
                "heatRate": round(random.uniform(8500, 9500), 1) if unit_type == "thermal" else None,
                "emissions": {
                    "co2": round(random.uniform(800, 1200), 1) if unit_type == "thermal" else 0,
                    "nox": round(random.uniform(1.5, 3.0), 2) if unit_type == "thermal" else 0,
                    "so2": round(random.uniform(0.5, 1.5), 2) if unit_type == "thermal" else 0
                }
            },
            "historyData": history_data,
            "alerts": [
                {
                    "level": "warning",
                    "message": "机组效率略低于设计值",
                    "timestamp": (datetime.now() - timedelta(hours=2)).isoformat()
                }
            ] if random.random() > 0.7 else []
        }
        
        return unit_detail
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取机组详情失败: {str(e)}")

@router.get("/export")
async def export_data(
    data_type: str = Query(..., description="数据类型: prices | units | trading | settlement"),
    format: str = Query("csv", description="导出格式: csv | excel | json"),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    """
    导出数据
    
    Args:
        data_type: 数据类型
        format: 导出格式
        start_date: 开始日期
        end_date: 结束日期
    """
    try:
        # 生成导出任务ID
        import uuid
        export_id = f"export-{uuid.uuid4().hex[:8]}"
        
        # 模拟导出处理
        export_info = {
            "exportId": export_id,
            "dataType": data_type,
            "format": format,
            "status": "processing",
            "progress": 0,
            "estimatedSize": f"{random.randint(1, 50)}MB",
            "estimatedTime": f"{random.randint(30, 300)}秒",
            "createdAt": datetime.now().isoformat(),
            "downloadUrl": None
        }
        
        # 模拟完成导出
        if random.random() > 0.3:  # 70% 成功率
            export_info.update({
                "status": "completed",
                "progress": 100,
                "downloadUrl": f"/api/data/download/{export_id}",
                "actualSize": f"{random.randint(1, 45)}MB",
                "completedAt": datetime.now().isoformat()
            })
        
        return export_info
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出数据失败: {str(e)}")

@router.get("/statistics")
async def get_data_statistics():
    """
    获取数据统计信息
    """
    try:
        current_date = datetime.now()
        
        statistics = {
            "overview": {
                "totalRecords": random.randint(1000000, 5000000),
                "todayRecords": random.randint(1000, 5000),
                "dataSize": f"{random.randint(100, 500)}GB",
                "lastUpdate": current_date.isoformat()
            },
            "dataTypes": {
                "marketPrices": {
                    "count": random.randint(100000, 500000),
                    "latestUpdate": (current_date - timedelta(minutes=5)).isoformat(),
                    "coverage": "99.8%"
                },
                "unitData": {
                    "count": random.randint(10000, 50000),
                    "latestUpdate": (current_date - timedelta(minutes=1)).isoformat(),
                    "coverage": "100%"
                },
                "tradingRecords": {
                    "count": random.randint(50000, 200000),
                    "latestUpdate": (current_date - timedelta(hours=1)).isoformat(),
                    "coverage": "99.9%"
                },
                "settlementData": {
                    "count": random.randint(5000, 20000),
                    "latestUpdate": (current_date - timedelta(hours=24)).isoformat(),
                    "coverage": "100%"
                }
            },
            "quality": {
                "completeness": round(random.uniform(0.95, 0.99), 3),
                "accuracy": round(random.uniform(0.98, 0.999), 3),
                "timeliness": round(random.uniform(0.92, 0.98), 3),
                "consistency": round(random.uniform(0.96, 0.99), 3)
            },
            "performance": {
                "avgQueryTime": f"{random.randint(50, 200)}ms",
                "cacheHitRate": f"{random.randint(85, 95)}%",
                "throughput": f"{random.randint(1000, 5000)} queries/min",
                "availability": "99.9%"
            }
        }
        
        return statistics
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取数据统计失败: {str(e)}")


# 前端需要但缺失的数据导出API端点

@router.post("/export-units")
async def export_units_data(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    unit_type: Optional[str] = None,
    format: str = "excel"
):
    """
    导出机组数据
    """
    try:
        # 生成导出任务ID
        export_task_id = f"units_export_{uuid.uuid4().hex[:8]}"
        
        export_data = {
            "task_id": export_task_id,
            "status": "completed",
            "type": "units",
            "format": format,
            "start_date": start_date or (datetime.now() - timedelta(days=30)).isoformat(),
            "end_date": end_date or datetime.now().isoformat(),
            "unit_type": unit_type,
            "record_count": random.randint(50, 200),
            "file_size": f"{random.randint(500, 2000)}KB",
            "download_url": f"/api/data/download/{export_task_id}",
            "created_at": datetime.now().isoformat(),
            "expires_at": (datetime.now() + timedelta(hours=24)).isoformat()
        }
        
        return {
            "success": True,
            "message": "机组数据导出任务创建成功",
            "data": export_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出机组数据失败: {str(e)}")


@router.get("/export-tasks")
async def get_export_tasks(
    page: int = 1,
    size: int = 10,
    status: Optional[str] = None
):
    """
    获取导出任务列表
    """
    try:
        # 生成模拟导出任务数据
        tasks = []
        statuses = ["pending", "processing", "completed", "failed"] if not status else [status]
        
        for i in range(size):
            task_status = random.choice(statuses)
            created_time = datetime.now() - timedelta(hours=random.randint(1, 72))
            
            task = {
                "task_id": f"export_{uuid.uuid4().hex[:8]}",
                "type": random.choice(["market_data", "units", "trading_records", "settlement"]),
                "format": random.choice(["excel", "csv", "pdf"]),
                "status": task_status,
                "progress": 100 if task_status == "completed" else random.randint(0, 90) if task_status == "processing" else 0,
                "record_count": random.randint(100, 1000),
                "file_size": f"{random.randint(100, 5000)}KB",
                "created_at": created_time.isoformat(),
                "completed_at": (created_time + timedelta(minutes=random.randint(1, 30))).isoformat() if task_status == "completed" else None,
                "download_url": f"/api/data/download/export_{uuid.uuid4().hex[:8]}" if task_status == "completed" else None,
                "expires_at": (created_time + timedelta(hours=24)).isoformat() if task_status == "completed" else None
            }
            tasks.append(task)
        
        return {
            "tasks": tasks,
            "pagination": {
                "page": page,
                "size": size,
                "total": random.randint(50, 200),
                "pages": random.randint(5, 20)
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取导出任务失败: {str(e)}")


@router.get("/export-templates")
async def get_export_templates():
    """
    获取导出模板列表
    """
    try:
        templates = [
            {
                "template_id": "market_data_standard",
                "name": "市场数据标准模板",
                "description": "包含电价、出清量、时间等标准字段",
                "type": "market_data",
                "fields": ["timestamp", "price", "volume", "cleared_volume", "market_type"],
                "format": ["excel", "csv"],
                "created_at": "2024-01-01T00:00:00",
                "usage_count": random.randint(50, 200)
            },
            {
                "template_id": "units_performance",
                "name": "机组性能报告模板",
                "description": "机组运行数据、效率指标、成本分析",
                "type": "units",
                "fields": ["unit_id", "capacity", "output", "efficiency", "cost", "availability"],
                "format": ["excel", "pdf"],
                "created_at": "2024-01-15T00:00:00",
                "usage_count": random.randint(30, 100)
            },
            {
                "template_id": "trading_summary",
                "name": "交易汇总模板",
                "description": "交易记录、中标情况、收益分析",
                "type": "trading",
                "fields": ["trade_id", "strategy", "bid_price", "cleared_status", "revenue"],
                "format": ["excel", "csv", "pdf"],
                "created_at": "2024-02-01T00:00:00",
                "usage_count": random.randint(80, 150)
            },
            {
                "template_id": "settlement_detail",
                "name": "结算明细模板",
                "description": "详细的结算数据、偏差分析、费用明细",
                "type": "settlement",
                "fields": ["settlement_id", "period", "energy", "deviation", "penalty", "net_payment"],
                "format": ["excel", "pdf"],
                "created_at": "2024-02-15T00:00:00",
                "usage_count": random.randint(40, 120)
            }
        ]
        
        return {
            "templates": templates,
            "total": len(templates)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取导出模板失败: {str(e)}")


@router.post("/create-export")
async def create_export_task(
    template_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    filters: Optional[Dict[str, Any]] = None,
    format: str = "excel"
):
    """
    创建导出任务
    """
    try:
        # 生成导出任务ID
        export_task_id = f"export_{uuid.uuid4().hex[:8]}"
        
        # 模拟任务创建
        task_data = {
            "task_id": export_task_id,
            "template_id": template_id,
            "status": "processing",
            "progress": 0,
            "format": format,
            "start_date": start_date or (datetime.now() - timedelta(days=30)).isoformat(),
            "end_date": end_date or datetime.now().isoformat(),
            "filters": filters or {},
            "estimated_records": random.randint(100, 5000),
            "estimated_size": f"{random.randint(500, 5000)}KB",
            "created_at": datetime.now().isoformat(),
            "estimated_completion": (datetime.now() + timedelta(minutes=random.randint(1, 10))).isoformat()
        }
        
        # 模拟任务快速完成
        import asyncio
        await asyncio.sleep(0.1)  # 模拟处理时间
        
        task_data.update({
            "status": "completed",
            "progress": 100,
            "actual_records": task_data["estimated_records"] + random.randint(-50, 50),
            "file_size": task_data["estimated_size"],
            "download_url": f"/api/data/download/{export_task_id}",
            "completed_at": datetime.now().isoformat(),
            "expires_at": (datetime.now() + timedelta(hours=24)).isoformat()
        })
        
        return {
            "success": True,
            "message": "导出任务创建成功",
            "data": task_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建导出任务失败: {str(e)}")


@router.post("/export-tasks/{task_id}/cancel")
async def cancel_export_task(task_id: str):
    """
    取消导出任务
    """
    try:
        # 模拟取消任务
        return {
            "success": True,
            "message": "导出任务已取消",
            "task_id": task_id,
            "status": "cancelled",
            "cancelled_at": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"取消导出任务失败: {str(e)}")


@router.get("/download/{task_id}")
async def download_export_file(task_id: str):
    """
    下载导出文件
    """
    try:
        # 生成模拟CSV内容
        if "units" in task_id:
            csv_content = "机组ID,机组名称,类型,容量(MW),当前出力(MW),效率(%),可用率(%),成本(元/MWh)\n"
            for i in range(50):
                csv_content += f"UNIT-{i+1:03d},机组{i+1},{random.choice(['火电', '燃气', '水电', '风电', '光伏'])},"
                csv_content += f"{random.randint(100,1000)},{random.randint(50,800)},{random.randint(35,45)},"
                csv_content += f"{random.randint(85,98)},{random.randint(300,600)}\n"
        else:
            csv_content = "数据ID,时间戳,数据类型,数值,单位,状态\n"
            for i in range(100):
                csv_content += f"DATA-{i+1:04d},{datetime.now().isoformat()},"
                csv_content += f"{random.choice(['电价', '电量', '负荷'])},{random.randint(100,500)},"
                csv_content += f"{random.choice(['元/MWh', 'MW', 'MW'])},正常\n"
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=export_{task_id}.csv"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"下载文件失败: {str(e)}")
