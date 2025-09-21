"""
数据采集管理API端点
包括市场数据爬取、数据源管理等功能
"""

from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import logging
import random

from app.services.market_data_crawler import market_data_crawler, DataSource, DataType

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/crawler/start")
async def start_data_crawler():
    """启动数据爬虫"""
    try:
        await market_data_crawler.start_crawling()
        return {
            "success": True,
            "message": "数据爬虫启动成功",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"启动数据爬虫失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"启动数据爬虫失败: {str(e)}")


@router.post("/crawler/stop")
async def stop_data_crawler():
    """停止数据爬虫"""
    try:
        await market_data_crawler.stop_crawling()
        return {
            "success": True,
            "message": "数据爬虫停止成功",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"停止数据爬虫失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"停止数据爬虫失败: {str(e)}")


@router.get("/crawler/status")
async def get_crawler_status():
    """获取数据爬虫状态"""
    try:
        status = market_data_crawler.get_crawler_status()
        return {
            "success": True,
            "data": status,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取爬虫状态失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取爬虫状态失败: {str(e)}")


@router.get("/sources")
async def get_data_sources():
    """获取数据源列表"""
    try:
        sources = []
        for source in DataSource:
            sources.append({
                "source_id": source.value,
                "source_name": source.value.replace("_", " ").title(),
                "description": _get_source_description(source),
                "status": "active",
                "data_types": [dt.value for dt in DataType if _is_source_data_type_compatible(source, dt)]
            })
        
        return {
            "success": True,
            "data": sources,
            "total_count": len(sources),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取数据源列表失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取数据源列表失败: {str(e)}")


@router.get("/data-types")
async def get_data_types():
    """获取数据类型列表"""
    try:
        data_types = []
        for dt in DataType:
            data_types.append({
                "type_id": dt.value,
                "type_name": dt.value.replace("_", " ").title(),
                "description": _get_data_type_description(dt),
                "update_frequency": _get_data_type_frequency(dt),
                "sources": [s.value for s in DataSource if _is_source_data_type_compatible(s, dt)]
            })
        
        return {
            "success": True,
            "data": data_types,
            "total_count": len(data_types),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取数据类型列表失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取数据类型列表失败: {str(e)}")


@router.get("/collection-summary")
async def get_collection_summary():
    """获取数据采集汇总信息"""
    try:
        status = market_data_crawler.get_crawler_status()
        
        # 统计信息
        total_sources = len(DataSource)
        active_crawlers = status["active_crawlers"]
        success_rate = 0.95  # 模拟成功率
        
        # 最近24小时采集统计
        recent_collections = []
        for i in range(24):
            hour_time = datetime.now() - timedelta(hours=i)
            recent_collections.append({
                "hour": hour_time.strftime("%H:00"),
                "collections": random.randint(50, 100),
                "success": random.randint(45, 95),
                "failed": random.randint(0, 10)
            })
        
        # 数据源状态统计
        source_stats = {}
        for source in DataSource:
            source_stats[source.value] = {
                "total_collections": random.randint(1000, 5000),
                "success_rate": round(random.uniform(0.90, 0.99), 3),
                "last_collection": (datetime.now() - timedelta(minutes=random.randint(1, 60))).isoformat(),
                "avg_response_time": round(random.uniform(0.5, 3.0), 2)
            }
        
        summary = {
            "overview": {
                "total_sources": total_sources,
                "active_crawlers": active_crawlers,
                "success_rate": success_rate,
                "is_running": status["is_running"],
                "last_update": datetime.now().isoformat()
            },
            "recent_collections": recent_collections,
            "source_statistics": source_stats,
            "data_quality": {
                "good": 0.92,
                "uncertain": 0.06,
                "bad": 0.02
            }
        }
        
        return {
            "success": True,
            "data": summary,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取采集汇总失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取采集汇总失败: {str(e)}")


@router.get("/latest-data/{data_type}")
async def get_latest_data(data_type: str):
    """获取最新采集的数据"""
    try:
        # 验证数据类型
        try:
            dt = DataType(data_type)
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的数据类型")
        
        # 模拟返回最新数据
        latest_data = market_data_crawler._generate_mock_data(dt)
        
        return {
            "success": True,
            "data_type": data_type,
            "data": latest_data,
            "collection_time": datetime.now().isoformat(),
            "quality": "GOOD",
            "source": "zhejiang_exchange"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取最新数据失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取最新数据失败: {str(e)}")


@router.get("/historical-data/{data_type}")
async def get_historical_data(
    data_type: str,
    start_time: str = Query(..., description="开始时间 (ISO格式)"),
    end_time: str = Query(..., description="结束时间 (ISO格式)"),
    limit: int = Query(100, description="最大记录数")
):
    """获取历史采集数据"""
    try:
        # 验证数据类型
        try:
            dt = DataType(data_type)
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的数据类型")
        
        start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
        end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
        
        # 生成历史数据
        historical_data = []
        current_time = start_dt
        count = 0
        
        while current_time <= end_dt and count < limit:
            data = market_data_crawler._generate_mock_data(dt)
            historical_data.append({
                "timestamp": current_time.isoformat(),
                "data": data,
                "quality": "GOOD",
                "source": "zhejiang_exchange"
            })
            
            # 根据数据类型确定时间间隔
            if dt == DataType.REAL_TIME_PRICE:
                current_time += timedelta(minutes=15)
            elif dt == DataType.DAY_AHEAD_PRICE:
                current_time += timedelta(hours=1)
            else:
                current_time += timedelta(minutes=30)
            
            count += 1
        
        return {
            "success": True,
            "data_type": data_type,
            "start_time": start_time,
            "end_time": end_time,
            "data": historical_data,
            "total_count": len(historical_data),
            "timestamp": datetime.now().isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取历史数据失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取历史数据失败: {str(e)}")


def _get_source_description(source: DataSource) -> str:
    """获取数据源描述"""
    descriptions = {
        DataSource.ZHEJIANG_EXCHANGE: "浙江省电力交易中心官方数据",
        DataSource.NATIONAL_GRID: "国家电网公司数据平台",
        DataSource.ENERGY_BUREAU: "国家能源局信息发布平台",
        DataSource.WEATHER_SERVICE: "国家气象局天气数据服务",
        DataSource.FUEL_MARKET: "燃料市场价格信息平台"
    }
    return descriptions.get(source, "未知数据源")


def _get_data_type_description(data_type: DataType) -> str:
    """获取数据类型描述"""
    descriptions = {
        DataType.DAY_AHEAD_PRICE: "次日电力市场出清电价",
        DataType.REAL_TIME_PRICE: "实时电力市场价格",
        DataType.CLEARING_RESULT: "电力市场出清结果",
        DataType.LOAD_FORECAST: "电力负荷预测数据",
        DataType.GENERATION_PLAN: "发电计划安排",
        DataType.AUXILIARY_SERVICE: "辅助服务市场信息",
        DataType.WEATHER_DATA: "气象条件数据",
        DataType.FUEL_PRICE: "燃料价格信息"
    }
    return descriptions.get(data_type, "未知数据类型")


def _get_data_type_frequency(data_type: DataType) -> str:
    """获取数据类型更新频率"""
    frequencies = {
        DataType.DAY_AHEAD_PRICE: "每日",
        DataType.REAL_TIME_PRICE: "每15分钟",
        DataType.CLEARING_RESULT: "每30分钟",
        DataType.LOAD_FORECAST: "每2小时",
        DataType.GENERATION_PLAN: "每日",
        DataType.AUXILIARY_SERVICE: "每小时",
        DataType.WEATHER_DATA: "每30分钟",
        DataType.FUEL_PRICE: "每4小时"
    }
    return frequencies.get(data_type, "未知")


def _is_source_data_type_compatible(source: DataSource, data_type: DataType) -> bool:
    """判断数据源和数据类型是否兼容"""
    compatibility = {
        DataSource.ZHEJIANG_EXCHANGE: [
            DataType.DAY_AHEAD_PRICE, DataType.REAL_TIME_PRICE, 
            DataType.CLEARING_RESULT, DataType.AUXILIARY_SERVICE
        ],
        DataSource.NATIONAL_GRID: [
            DataType.LOAD_FORECAST, DataType.GENERATION_PLAN
        ],
        DataSource.ENERGY_BUREAU: [
            DataType.GENERATION_PLAN, DataType.AUXILIARY_SERVICE
        ],
        DataSource.WEATHER_SERVICE: [
            DataType.WEATHER_DATA
        ],
        DataSource.FUEL_MARKET: [
            DataType.FUEL_PRICE
        ]
    }
    return data_type in compatibility.get(source, [])
