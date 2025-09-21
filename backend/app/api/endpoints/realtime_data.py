"""
实时数据和历史数据 API
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from datetime import datetime, timedelta
from typing import List, Optional
import logging

from app.services.timeseries_service import timeseries_service
from app.services.data_generator import business_data_generator
from app.api.endpoints.auth import get_current_user

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/realtime/stations")
async def get_realtime_station_data(
    station_ids: Optional[str] = Query(None, description="逗号分隔的电站ID列表"),
    current_user: dict = Depends(get_current_user)
):
    """获取电站实时数据"""
    try:
        # 获取最新的电站数据
        latest_data = timeseries_service.query_latest_data("station_data", limit=100)
        
        # 如果指定了电站ID，进行过滤
        if station_ids:
            station_id_list = [int(id.strip()) for id in station_ids.split(",")]
            latest_data = [
                data for data in latest_data 
                if int(data.get("station_id", 0)) in station_id_list
            ]
        
        return {
            "timestamp": datetime.now().isoformat(),
            "count": len(latest_data),
            "data": latest_data
        }
        
    except Exception as e:
        logger.error(f"获取实时电站数据失败: {e}")
        raise HTTPException(status_code=500, detail=f"获取实时电站数据失败: {str(e)}")


@router.get("/realtime/vpps")
async def get_realtime_vpp_data(
    vpp_ids: Optional[str] = Query(None, description="逗号分隔的虚拟电厂ID列表"),
    current_user: dict = Depends(get_current_user)
):
    """获取虚拟电厂实时数据"""
    try:
        # 获取最新的虚拟电厂数据
        latest_data = timeseries_service.query_latest_data("vpp_data", limit=50)
        
        # 如果指定了虚拟电厂ID，进行过滤
        if vpp_ids:
            vpp_id_list = [int(id.strip()) for id in vpp_ids.split(",")]
            latest_data = [
                data for data in latest_data 
                if int(data.get("vpp_id", 0)) in vpp_id_list
            ]
        
        return {
            "timestamp": datetime.now().isoformat(),
            "count": len(latest_data),
            "data": latest_data
        }
        
    except Exception as e:
        logger.error(f"获取实时虚拟电厂数据失败: {e}")
        raise HTTPException(status_code=500, detail=f"获取实时虚拟电厂数据失败: {str(e)}")


@router.get("/realtime/market")
async def get_realtime_market_data(
    current_user: dict = Depends(get_current_user)
):
    """获取市场实时数据"""
    try:
        # 获取最新的市场数据
        latest_data = timeseries_service.query_latest_data("market_data", limit=10)
        
        return {
            "timestamp": datetime.now().isoformat(),
            "count": len(latest_data),
            "data": latest_data
        }
        
    except Exception as e:
        logger.error(f"获取实时市场数据失败: {e}")
        raise HTTPException(status_code=500, detail=f"获取实时市场数据失败: {str(e)}")


@router.get("/historical/stations/{station_id}")
async def get_historical_station_data(
    station_id: int,
    hours: int = Query(24, ge=1, le=168, description="查询时间范围（小时）"),
    aggregation: str = Query("5m", description="数据聚合间隔"),
    current_user: dict = Depends(get_current_user)
):
    """获取电站历史数据"""
    try:
        start_time = datetime.now() - timedelta(hours=hours)
        end_time = datetime.now()
        
        # 查询历史数据
        historical_data = timeseries_service.query_station_data(
            station_id=station_id,
            start_time=start_time,
            end_time=end_time,
            aggregation=aggregation
        )
        
        return {
            "station_id": station_id,
            "start_time": start_time.isoformat(),
            "end_time": end_time.isoformat(),
            "hours": hours,
            "aggregation": aggregation,
            "count": len(historical_data),
            "data": historical_data
        }
        
    except Exception as e:
        logger.error(f"获取电站历史数据失败 (station_id={station_id}): {e}")
        raise HTTPException(status_code=500, detail=f"获取电站历史数据失败: {str(e)}")


@router.get("/historical/vpps/{vpp_id}")
async def get_historical_vpp_data(
    vpp_id: int,
    hours: int = Query(24, ge=1, le=168, description="查询时间范围（小时）"),
    aggregation: str = Query("5m", description="数据聚合间隔"),
    current_user: dict = Depends(get_current_user)
):
    """获取虚拟电厂历史数据"""
    try:
        start_time = datetime.now() - timedelta(hours=hours)
        end_time = datetime.now()
        
        # 查询历史数据
        historical_data = timeseries_service.query_vpp_data(
            vpp_id=vpp_id,
            start_time=start_time,
            end_time=end_time,
            aggregation=aggregation
        )
        
        return {
            "vpp_id": vpp_id,
            "start_time": start_time.isoformat(),
            "end_time": end_time.isoformat(),
            "hours": hours,
            "aggregation": aggregation,
            "count": len(historical_data),
            "data": historical_data
        }
        
    except Exception as e:
        logger.error(f"获取虚拟电厂历史数据失败 (vpp_id={vpp_id}): {e}")
        raise HTTPException(status_code=500, detail=f"获取虚拟电厂历史数据失败: {str(e)}")


@router.get("/statistics")
async def get_data_statistics(
    current_user: dict = Depends(get_current_user)
):
    """获取数据统计信息"""
    try:
        stats = timeseries_service.get_data_statistics()
        
        return {
            "timestamp": datetime.now().isoformat(),
            "statistics": stats
        }
        
    except Exception as e:
        logger.error(f"获取数据统计失败: {e}")
        raise HTTPException(status_code=500, detail=f"获取数据统计失败: {str(e)}")


@router.get("/health")
async def get_data_service_health():
    """检查数据服务健康状态"""
    try:
        # 尝试查询最新数据来检查服务状态
        station_data = timeseries_service.query_latest_data("station_data", limit=1)
        vpp_data = timeseries_service.query_latest_data("vpp_data", limit=1)
        
        return {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "services": {
                "influxdb": "connected",
                "station_data_available": len(station_data) > 0,
                "vpp_data_available": len(vpp_data) > 0
            }
        }
        
    except Exception as e:
        logger.error(f"数据服务健康检查失败: {e}")
        return {
            "status": "unhealthy",
            "timestamp": datetime.now().isoformat(),
            "error": str(e)
        }


@router.post("/generate-historical")
async def generate_historical_data(
    days: int = Query(7, ge=1, le=30, description="生成历史数据的天数"),
    current_user: dict = Depends(get_current_user)
):
    """手动生成历史数据（管理员功能）"""
    try:
        # 检查用户权限
        if current_user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="需要管理员权限")

        # 导入数据生成器
        from app.services.data_generator import business_data_generator

        # 异步生成历史数据
        import asyncio
        asyncio.create_task(business_data_generator.generate_historical_data(days))

        return {
            "message": f"开始生成 {days} 天的历史数据",
            "days": days,
            "status": "started",
            "timestamp": datetime.now().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"生成历史数据失败: {e}")
        raise HTTPException(status_code=500, detail=f"生成历史数据失败: {str(e)}")


@router.get("/dashboard/summary")
async def get_dashboard_summary():
    """获取仪表盘摘要数据（临时移除认证用于测试）"""
    try:
        # 获取最新的电站和虚拟电厂数据
        station_data = timeseries_service.query_latest_data("station_data", limit=100)
        vpp_data = timeseries_service.query_latest_data("vpp_data", limit=50)
        market_data = timeseries_service.query_latest_data("market_data", limit=1)
        
        # 计算摘要统计
        total_stations = len(station_data)
        online_stations = len([d for d in station_data if d.get("availability", 0) > 0])
        
        total_capacity = sum(d.get("active_power", 0) for d in station_data)
        total_vpp_output = sum(d.get("total_active_power", 0) for d in vpp_data)
        
        avg_efficiency = sum(d.get("efficiency", 0) for d in station_data) / len(station_data) if station_data else 0
        
        # 市场信息
        current_price = market_data[0].get("electricity_price", 0) if market_data else 0
        
        return {
            "timestamp": datetime.now().isoformat(),
            "summary": {
                "stations": {
                    "total": total_stations,
                    "online": online_stations,
                    "offline": total_stations - online_stations,
                    "online_rate": (online_stations / total_stations * 100) if total_stations > 0 else 0
                },
                "power": {
                    "total_capacity": round(total_capacity, 2),
                    "vpp_output": round(total_vpp_output, 2),
                    "utilization_rate": round((total_vpp_output / total_capacity * 100) if total_capacity > 0 else 0, 2)
                },
                "efficiency": {
                    "average": round(avg_efficiency * 100, 2)
                },
                "market": {
                    "current_price": round(current_price, 2),
                    "price_unit": "元/MWh"
                },
                "vpps": {
                    "total": len(vpp_data),
                    "active": len([d for d in vpp_data if d.get("total_active_power", 0) > 0])
                }
            }
        }
        
    except Exception as e:
        logger.error(f"获取仪表盘摘要失败: {e}")
        raise HTTPException(status_code=500, detail=f"获取仪表盘摘要失败: {str(e)}")


@router.get("/generate-test-data")
async def generate_test_data():
    """立即生成测试数据（GET方法）"""
    return await _generate_test_data_internal()


@router.post("/generate-test-data") 
async def generate_test_data_post():
    """立即生成测试数据（POST方法）- 前端兼容性"""
    return await _generate_test_data_internal()


async def _generate_test_data_internal():
    """立即生成测试数据（无需认证）"""
    try:
        from app.services.data_generator import business_data_generator

        # 立即生成一轮测试数据
        await business_data_generator._generate_station_data()
        await business_data_generator._generate_vpp_data()
        await business_data_generator._generate_market_data()

        return {
            "message": "测试数据生成成功",
            "timestamp": datetime.now().isoformat(),
            "data_types": ["station_data", "vpp_data", "market_data"]
        }

    except Exception as e:
        logger.error(f"生成测试数据失败: {e}")
        raise HTTPException(status_code=500, detail=f"生成测试数据失败: {str(e)}")


@router.get("/test-data-status")
async def test_data_status():
    """检查数据状态（无需认证）"""
    try:
        # 检查各类数据的可用性
        station_data = timeseries_service.query_latest_data("station_data", limit=5)
        vpp_data = timeseries_service.query_latest_data("vpp_data", limit=3)
        market_data = timeseries_service.query_latest_data("market_data", limit=1)

        return {
            "timestamp": datetime.now().isoformat(),
            "data_status": {
                "station_data": {
                    "count": len(station_data),
                    "available": len(station_data) > 0,
                    "sample": station_data[0] if station_data else None
                },
                "vpp_data": {
                    "count": len(vpp_data),
                    "available": len(vpp_data) > 0,
                    "sample": vpp_data[0] if vpp_data else None
                },
                "market_data": {
                    "count": len(market_data),
                    "available": len(market_data) > 0,
                    "sample": market_data[0] if market_data else None
                }
            }
        }

    except Exception as e:
        logger.error(f"检查数据状态失败: {e}")
        raise HTTPException(status_code=500, detail=f"检查数据状态失败: {str(e)}")
