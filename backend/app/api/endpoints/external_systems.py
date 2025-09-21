"""
外部系统集成API端点
包括SCADA系统和智能电表数据采集接口
"""

from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import logging

from app.services.scada_simulator import scada_simulator, SCADADataPoint, EquipmentInfo
from app.services.smart_meter_simulator import smart_meter_simulator, MeterReading, MeterInfo, TariffReading

router = APIRouter()
logger = logging.getLogger(__name__)


# SCADA系统相关端点
@router.post("/scada/connect")
async def connect_scada():
    """连接SCADA系统"""
    try:
        success = await scada_simulator.connect()
        if success:
            return {
                "success": True,
                "message": "SCADA系统连接成功",
                "timestamp": datetime.now().isoformat()
            }
        else:
            raise HTTPException(status_code=500, detail="SCADA系统连接失败")
    except Exception as e:
        logger.error(f"SCADA连接失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"SCADA连接失败: {str(e)}")


@router.post("/scada/disconnect")
async def disconnect_scada():
    """断开SCADA系统连接"""
    try:
        await scada_simulator.disconnect()
        return {
            "success": True,
            "message": "SCADA系统连接已断开",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"SCADA断开失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"SCADA断开失败: {str(e)}")


@router.get("/scada/equipment")
async def get_scada_equipment():
    """获取SCADA设备列表"""
    try:
        equipment_list = scada_simulator.get_equipment_list()
        
        equipment_data = []
        for eq in equipment_list:
            equipment_data.append({
                "equipment_id": eq.equipment_id,
                "equipment_name": eq.equipment_name,
                "equipment_type": eq.equipment_type,
                "status": eq.status.value,
                "location": eq.location,
                "manufacturer": eq.manufacturer,
                "model": eq.model,
                "installation_date": eq.installation_date.isoformat()
            })
        
        return {
            "success": True,
            "data": equipment_data,
            "total_count": len(equipment_data),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取SCADA设备列表失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取SCADA设备列表失败: {str(e)}")


@router.get("/scada/realtime/{equipment_id}")
async def get_scada_realtime_data(equipment_id: str):
    """获取SCADA设备实时数据"""
    try:
        data_points = scada_simulator.get_real_time_data(equipment_id)
        
        data_list = []
        for dp in data_points:
            data_list.append({
                "tag_name": dp.tag_name,
                "value": dp.value,
                "unit": dp.unit,
                "quality": dp.quality,
                "timestamp": dp.timestamp.isoformat(),
                "description": dp.description
            })
        
        return {
            "success": True,
            "equipment_id": equipment_id,
            "data": data_list,
            "timestamp": datetime.now().isoformat()
        }
    except ConnectionError as e:
        raise HTTPException(status_code=503, detail="SCADA系统未连接")
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"获取SCADA实时数据失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取SCADA实时数据失败: {str(e)}")


@router.get("/scada/historical/{equipment_id}")
async def get_scada_historical_data(
    equipment_id: str,
    start_time: str = Query(..., description="开始时间 (ISO格式)"),
    end_time: str = Query(..., description="结束时间 (ISO格式)")
):
    """获取SCADA设备历史数据"""
    try:
        start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
        end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
        
        data_points = scada_simulator.get_historical_data(equipment_id, start_dt, end_dt)
        
        data_list = []
        for dp in data_points:
            data_list.append({
                "tag_name": dp.tag_name,
                "value": dp.value,
                "unit": dp.unit,
                "quality": dp.quality,
                "timestamp": dp.timestamp.isoformat(),
                "description": dp.description
            })
        
        return {
            "success": True,
            "equipment_id": equipment_id,
            "start_time": start_time,
            "end_time": end_time,
            "data": data_list,
            "data_count": len(data_list),
            "timestamp": datetime.now().isoformat()
        }
    except ConnectionError as e:
        raise HTTPException(status_code=503, detail="SCADA系统未连接")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"获取SCADA历史数据失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取SCADA历史数据失败: {str(e)}")


@router.get("/scada/alarms")
async def get_scada_alarms(equipment_id: Optional[str] = None):
    """获取SCADA告警信息"""
    try:
        alarms = scada_simulator.get_alarms(equipment_id)
        
        return {
            "success": True,
            "equipment_id": equipment_id,
            "alarms": alarms,
            "alarm_count": len(alarms),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取SCADA告警失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取SCADA告警失败: {str(e)}")


# 智能电表相关端点
@router.post("/smart-meter/connect")
async def connect_smart_meter():
    """连接智能电表采集系统"""
    try:
        success = await smart_meter_simulator.connect()
        if success:
            return {
                "success": True,
                "message": "智能电表采集系统连接成功",
                "timestamp": datetime.now().isoformat()
            }
        else:
            raise HTTPException(status_code=500, detail="智能电表采集系统连接失败")
    except Exception as e:
        logger.error(f"智能电表连接失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"智能电表连接失败: {str(e)}")


@router.post("/smart-meter/disconnect")
async def disconnect_smart_meter():
    """断开智能电表采集系统连接"""
    try:
        await smart_meter_simulator.disconnect()
        return {
            "success": True,
            "message": "智能电表采集系统连接已断开",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"智能电表断开失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"智能电表断开失败: {str(e)}")


@router.get("/smart-meter/meters")
async def get_smart_meters():
    """获取智能电表列表"""
    try:
        meters = smart_meter_simulator.get_meter_list()
        
        meter_data = []
        for meter in meters:
            meter_data.append({
                "meter_id": meter.meter_id,
                "meter_address": meter.meter_address,
                "meter_type": meter.meter_type.value,
                "manufacturer": meter.manufacturer,
                "model": meter.model,
                "installation_date": meter.installation_date.isoformat(),
                "location": meter.location,
                "customer_id": meter.customer_id,
                "customer_name": meter.customer_name,
                "status": meter.status.value,
                "communication_protocol": meter.communication_protocol
            })
        
        return {
            "success": True,
            "data": meter_data,
            "total_count": len(meter_data),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取智能电表列表失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取智能电表列表失败: {str(e)}")


@router.get("/smart-meter/reading/{meter_id}")
async def get_meter_reading(meter_id: str):
    """获取电表读数"""
    try:
        reading = smart_meter_simulator.read_meter_data(meter_id)
        
        if not reading:
            raise HTTPException(status_code=404, detail="电表离线或不存在")
        
        reading_data = {
            "meter_id": reading.meter_id,
            "timestamp": reading.timestamp.isoformat(),
            "active_energy_total": reading.active_energy_total,
            "reactive_energy_total": reading.reactive_energy_total,
            "active_power": reading.active_power,
            "reactive_power": reading.reactive_power,
            "voltage_a": reading.voltage_a,
            "voltage_b": reading.voltage_b,
            "voltage_c": reading.voltage_c,
            "current_a": reading.current_a,
            "current_b": reading.current_b,
            "current_c": reading.current_c,
            "frequency": reading.frequency,
            "power_factor": reading.power_factor,
            "temperature": reading.temperature,
            "signal_strength": reading.signal_strength
        }
        
        return {
            "success": True,
            "data": reading_data,
            "timestamp": datetime.now().isoformat()
        }
    except ConnectionError as e:
        raise HTTPException(status_code=503, detail="智能电表采集系统未连接")
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"获取电表读数失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取电表读数失败: {str(e)}")


@router.get("/smart-meter/tariff/{meter_id}")
async def get_meter_tariff_data(meter_id: str):
    """获取电表分时电价数据"""
    try:
        tariff_data = smart_meter_simulator.read_tariff_data(meter_id)
        
        if not tariff_data:
            raise HTTPException(status_code=404, detail="电表不支持分时电价或离线")
        
        tariff_result = {
            "meter_id": tariff_data.meter_id,
            "timestamp": tariff_data.timestamp.isoformat(),
            "peak_energy": tariff_data.peak_energy,
            "valley_energy": tariff_data.valley_energy,
            "flat_energy": tariff_data.flat_energy,
            "peak_demand": tariff_data.peak_demand,
            "valley_demand": tariff_data.valley_demand,
            "flat_demand": tariff_data.flat_demand
        }
        
        return {
            "success": True,
            "data": tariff_result,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取分时电价数据失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取分时电价数据失败: {str(e)}")


@router.get("/smart-meter/status")
async def get_meter_status_summary():
    """获取电表状态汇总"""
    try:
        status_summary = smart_meter_simulator.get_meter_status_summary()
        
        return {
            "success": True,
            "data": status_summary,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取电表状态汇总失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取电表状态汇总失败: {str(e)}")


@router.get("/smart-meter/historical/{meter_id}")
async def get_meter_historical_data(
    meter_id: str,
    start_time: str = Query(..., description="开始时间 (ISO格式)"),
    end_time: str = Query(..., description="结束时间 (ISO格式)"),
    interval_minutes: int = Query(15, description="数据间隔（分钟）")
):
    """获取电表历史数据"""
    try:
        start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
        end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
        
        readings = smart_meter_simulator.get_historical_data(meter_id, start_dt, end_dt, interval_minutes)
        
        reading_list = []
        for reading in readings:
            reading_list.append({
                "timestamp": reading.timestamp.isoformat(),
                "active_energy_total": reading.active_energy_total,
                "active_power": reading.active_power,
                "voltage_a": reading.voltage_a,
                "current_a": reading.current_a,
                "frequency": reading.frequency,
                "power_factor": reading.power_factor
            })
        
        return {
            "success": True,
            "meter_id": meter_id,
            "start_time": start_time,
            "end_time": end_time,
            "interval_minutes": interval_minutes,
            "data": reading_list,
            "data_count": len(reading_list),
            "timestamp": datetime.now().isoformat()
        }
    except ConnectionError as e:
        raise HTTPException(status_code=503, detail="智能电表采集系统未连接")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"获取电表历史数据失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取电表历史数据失败: {str(e)}")
