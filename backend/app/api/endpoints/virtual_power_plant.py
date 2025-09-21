"""
虚拟电厂管理 API
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from typing import List, Optional
from datetime import datetime, timedelta
import random
import json

from app.core.database import get_db
from app.models.virtual_power_plant import (
    VirtualPowerPlant, PowerStation, VirtualPowerPlantStation, 
    StationData, VirtualPowerPlantAggregation,
    VirtualPowerPlantStatus, PowerStationType, PowerStationStatus
)
# from app.api.endpoints.auth import get_current_user

router = APIRouter()


@router.get("/virtual-power-plants")
async def get_virtual_power_plants(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """获取虚拟电厂列表"""
    try:
        # 构建查询
        query = db.query(VirtualPowerPlant)
        
        if status:
            query = query.filter(VirtualPowerPlant.status == status)
        
        # 获取总数
        total = query.count()
        
        # 分页查询
        vpps = query.offset(skip).limit(limit).all()
        
        # 转换为响应格式
        vpp_list = []
        for vpp in vpps:
            # 获取关联的电站数量
            station_count = db.query(VirtualPowerPlantStation).filter(
                and_(
                    VirtualPowerPlantStation.vpp_id == vpp.id,
                    VirtualPowerPlantStation.is_active == True
                )
            ).count()
            
            vpp_data = {
                "id": vpp.id,
                "name": vpp.name,
                "code": vpp.code,
                "description": vpp.description,
                "region": vpp.region,
                "operator": vpp.operator,
                "totalCapacity": vpp.total_capacity,
                "availableCapacity": vpp.available_capacity,
                "currentOutput": vpp.current_output,
                "status": vpp.status.value,
                "isCertified": vpp.is_certified,
                "certificationLevel": vpp.certification_level,
                "overallRating": vpp.overall_rating,
                "stationCount": station_count,
                "createdAt": vpp.created_at.isoformat() if vpp.created_at else None,
                "updatedAt": vpp.updated_at.isoformat() if vpp.updated_at else None
            }
            vpp_list.append(vpp_data)
        
        return {
            "data": vpp_list,
            "total": total,
            "skip": skip,
            "limit": limit
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取虚拟电厂列表失败: {str(e)}")


@router.post("/virtual-power-plants")
async def create_virtual_power_plant(
    vpp_data: dict,
    db: Session = Depends(get_db),
):
    """创建虚拟电厂"""
    try:
        # 检查编码是否已存在
        existing_vpp = db.query(VirtualPowerPlant).filter(
            VirtualPowerPlant.code == vpp_data.get("code")
        ).first()
        
        if existing_vpp:
            raise HTTPException(status_code=400, detail="虚拟电厂编码已存在")
        
        # 创建虚拟电厂
        new_vpp = VirtualPowerPlant(
            name=vpp_data.get("name"),
            code=vpp_data.get("code"),
            description=vpp_data.get("description", ""),
            region=vpp_data.get("region", ""),
            operator=vpp_data.get("operator", ""),
            contact_person=vpp_data.get("contactPerson", ""),
            contact_phone=vpp_data.get("contactPhone", ""),
            status=VirtualPowerPlantStatus.ACTIVE,
            created_by=1  # Mock user ID
        )
        
        db.add(new_vpp)
        db.commit()
        db.refresh(new_vpp)
        
        return {
            "id": new_vpp.id,
            "name": new_vpp.name,
            "code": new_vpp.code,
            "message": "虚拟电厂创建成功"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"创建虚拟电厂失败: {str(e)}")


@router.get("/virtual-power-plants/{vpp_id}")
async def get_virtual_power_plant(
    vpp_id: int,
    db: Session = Depends(get_db),
):
    """获取虚拟电厂详情"""
    try:
        vpp = db.query(VirtualPowerPlant).filter(VirtualPowerPlant.id == vpp_id).first()
        
        if not vpp:
            raise HTTPException(status_code=404, detail="虚拟电厂不存在")
        
        # 获取关联的电站
        stations_query = db.query(VirtualPowerPlantStation, PowerStation).join(
            PowerStation, VirtualPowerPlantStation.station_id == PowerStation.id
        ).filter(
            and_(
                VirtualPowerPlantStation.vpp_id == vpp_id,
                VirtualPowerPlantStation.is_active == True
            )
        )
        
        stations = []
        for vpp_station, station in stations_query.all():
            station_data = {
                "id": station.id,
                "name": station.name,
                "code": station.code,
                "type": station.station_type.value,
                "installedCapacity": station.installed_capacity,
                "currentOutput": station.current_output,
                "status": station.status.value,
                "efficiency": station.efficiency,
                "joinDate": vpp_station.join_date.isoformat() if vpp_station.join_date else None,
                "weight": vpp_station.weight,
                "priority": vpp_station.priority,
                "revenueShare": vpp_station.revenue_share
            }
            stations.append(station_data)
        
        # 获取最新的聚合数据
        latest_aggregation = db.query(VirtualPowerPlantAggregation).filter(
            VirtualPowerPlantAggregation.vpp_id == vpp_id
        ).order_by(VirtualPowerPlantAggregation.timestamp.desc()).first()
        
        aggregation_data = None
        if latest_aggregation:
            aggregation_data = {
                "totalActivePower": latest_aggregation.total_active_power,
                "totalCapacity": latest_aggregation.total_capacity,
                "availableCapacity": latest_aggregation.available_capacity,
                "onlineStations": latest_aggregation.online_stations,
                "totalStations": latest_aggregation.total_stations,
                "avgEfficiency": latest_aggregation.avg_efficiency,
                "totalRevenue": latest_aggregation.total_revenue,
                "netProfit": latest_aggregation.net_profit,
                "upwardRegulation": latest_aggregation.upward_regulation,
                "downwardRegulation": latest_aggregation.downward_regulation,
                "timestamp": latest_aggregation.timestamp.isoformat()
            }
        
        return {
            "id": vpp.id,
            "name": vpp.name,
            "code": vpp.code,
            "description": vpp.description,
            "region": vpp.region,
            "operator": vpp.operator,
            "contactPerson": vpp.contact_person,
            "contactPhone": vpp.contact_phone,
            "totalCapacity": vpp.total_capacity,
            "availableCapacity": vpp.available_capacity,
            "currentOutput": vpp.current_output,
            "status": vpp.status.value,
            "isCertified": vpp.is_certified,
            "certificationLevel": vpp.certification_level,
            "capabilityScore": vpp.capability_score,
            "responseScore": vpp.response_score,
            "overallRating": vpp.overall_rating,
            "lastRatingDate": vpp.last_rating_date.isoformat() if vpp.last_rating_date else None,
            "stations": stations,
            "aggregationData": aggregation_data,
            "createdAt": vpp.created_at.isoformat() if vpp.created_at else None,
            "updatedAt": vpp.updated_at.isoformat() if vpp.updated_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取虚拟电厂详情失败: {str(e)}")


@router.put("/virtual-power-plants/{vpp_id}")
async def update_virtual_power_plant(
    vpp_id: int,
    vpp_data: dict,
    db: Session = Depends(get_db),
):
    """更新虚拟电厂"""
    try:
        vpp = db.query(VirtualPowerPlant).filter(VirtualPowerPlant.id == vpp_id).first()
        
        if not vpp:
            raise HTTPException(status_code=404, detail="虚拟电厂不存在")
        
        # 更新字段
        if "name" in vpp_data:
            vpp.name = vpp_data["name"]
        if "description" in vpp_data:
            vpp.description = vpp_data["description"]
        if "region" in vpp_data:
            vpp.region = vpp_data["region"]
        if "operator" in vpp_data:
            vpp.operator = vpp_data["operator"]
        if "contactPerson" in vpp_data:
            vpp.contact_person = vpp_data["contactPerson"]
        if "contactPhone" in vpp_data:
            vpp.contact_phone = vpp_data["contactPhone"]
        if "status" in vpp_data:
            vpp.status = VirtualPowerPlantStatus(vpp_data["status"])
        
        vpp.updated_at = datetime.now()
        
        db.commit()
        db.refresh(vpp)
        
        return {
            "id": vpp.id,
            "message": "虚拟电厂更新成功"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"更新虚拟电厂失败: {str(e)}")


@router.delete("/virtual-power-plants/{vpp_id}")
async def delete_virtual_power_plant(
    vpp_id: int,
    db: Session = Depends(get_db),
):
    """删除虚拟电厂"""
    try:
        vpp = db.query(VirtualPowerPlant).filter(VirtualPowerPlant.id == vpp_id).first()
        
        if not vpp:
            raise HTTPException(status_code=404, detail="虚拟电厂不存在")
        
        # 检查是否有关联的电站
        station_count = db.query(VirtualPowerPlantStation).filter(
            and_(
                VirtualPowerPlantStation.vpp_id == vpp_id,
                VirtualPowerPlantStation.is_active == True
            )
        ).count()
        
        if station_count > 0:
            raise HTTPException(status_code=400, detail="请先移除所有关联的电站")
        
        # 删除虚拟电厂
        db.delete(vpp)
        db.commit()
        
        return {"message": "虚拟电厂删除成功"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"删除虚拟电厂失败: {str(e)}")


# ================================
# 电站管理 API
# ================================

@router.get("/power-stations")
async def get_power_stations(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    station_type: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """获取电站列表"""
    try:
        # 构建查询
        query = db.query(PowerStation)

        if station_type:
            query = query.filter(PowerStation.station_type == station_type)
        if status:
            query = query.filter(PowerStation.status == status)

        # 获取总数
        total = query.count()

        # 分页查询
        stations = query.offset(skip).limit(limit).all()

        # 转换为响应格式
        station_list = []
        for station in stations:
            # 检查是否已加入虚拟电厂
            vpp_association = db.query(VirtualPowerPlantStation).filter(
                and_(
                    VirtualPowerPlantStation.station_id == station.id,
                    VirtualPowerPlantStation.is_active == True
                )
            ).first()

            station_data = {
                "id": station.id,
                "name": station.name,
                "code": station.code,
                "type": station.station_type.value,
                "location": station.location,
                "owner": station.owner,
                "operator": station.operator,
                "installedCapacity": station.installed_capacity,
                "currentOutput": station.current_output,
                "status": station.status.value,
                "efficiency": station.efficiency,
                "availability": station.availability,
                "isControllable": station.is_controllable,
                "isObservable": station.is_observable,
                "isMeasurable": station.is_measurable,
                "isAdjustable": station.is_adjustable,
                "variableCost": station.variable_cost,
                "isInVPP": vpp_association is not None,
                "vppId": vpp_association.vpp_id if vpp_association else None,
                "createdAt": station.created_at.isoformat() if station.created_at else None
            }
            station_list.append(station_data)

        return {
            "data": station_list,
            "total": total,
            "skip": skip,
            "limit": limit
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取电站列表失败: {str(e)}")


@router.post("/power-stations")
async def create_power_station(
    station_data: dict,
    db: Session = Depends(get_db),
):
    """创建电站"""
    try:
        # 检查编码是否已存在
        existing_station = db.query(PowerStation).filter(
            PowerStation.code == station_data.get("code")
        ).first()

        if existing_station:
            raise HTTPException(status_code=400, detail="电站编码已存在")

        # 创建电站
        new_station = PowerStation(
            name=station_data.get("name"),
            code=station_data.get("code"),
            station_type=PowerStationType(station_data.get("type")),
            location=station_data.get("location", ""),
            latitude=station_data.get("latitude"),
            longitude=station_data.get("longitude"),
            owner=station_data.get("owner", ""),
            operator=station_data.get("operator", ""),
            installed_capacity=station_data.get("installedCapacity", 0),
            rated_power=station_data.get("ratedPower"),
            min_output=station_data.get("minOutput", 0),
            max_output=station_data.get("maxOutput"),
            efficiency=station_data.get("efficiency", 0),
            status=PowerStationStatus.OFFLINE,
            is_controllable=station_data.get("isControllable", False),
            is_observable=station_data.get("isObservable", False),
            is_measurable=station_data.get("isMeasurable", False),
            is_adjustable=station_data.get("isAdjustable", False),
            variable_cost=station_data.get("variableCost", 0),
            fixed_cost=station_data.get("fixedCost", 0),
            startup_cost=station_data.get("startupCost", 0)
        )

        db.add(new_station)
        db.commit()
        db.refresh(new_station)

        return {
            "id": new_station.id,
            "name": new_station.name,
            "code": new_station.code,
            "message": "电站创建成功"
        }

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"创建电站失败: {str(e)}")


@router.post("/virtual-power-plants/{vpp_id}/stations/{station_id}")
async def add_station_to_vpp(
    vpp_id: int,
    station_id: int,
    association_data: dict = {},
    db: Session = Depends(get_db),
):
    """将电站添加到虚拟电厂"""
    try:
        # 检查虚拟电厂是否存在
        vpp = db.query(VirtualPowerPlant).filter(VirtualPowerPlant.id == vpp_id).first()
        if not vpp:
            raise HTTPException(status_code=404, detail="虚拟电厂不存在")

        # 检查电站是否存在
        station = db.query(PowerStation).filter(PowerStation.id == station_id).first()
        if not station:
            raise HTTPException(status_code=404, detail="电站不存在")

        # 检查是否已经关联
        existing_association = db.query(VirtualPowerPlantStation).filter(
            and_(
                VirtualPowerPlantStation.vpp_id == vpp_id,
                VirtualPowerPlantStation.station_id == station_id,
                VirtualPowerPlantStation.is_active == True
            )
        ).first()

        if existing_association:
            raise HTTPException(status_code=400, detail="电站已在该虚拟电厂中")

        # 创建关联
        new_association = VirtualPowerPlantStation(
            vpp_id=vpp_id,
            station_id=station_id,
            weight=association_data.get("weight", 1.0),
            priority=association_data.get("priority", 1),
            revenue_share=association_data.get("revenueShare", 0.0)
        )

        db.add(new_association)

        # 更新虚拟电厂的总容量
        vpp.total_capacity = (vpp.total_capacity or 0) + station.installed_capacity
        vpp.available_capacity = (vpp.available_capacity or 0) + station.installed_capacity

        db.commit()

        return {"message": "电站添加成功"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"添加电站失败: {str(e)}")


@router.delete("/virtual-power-plants/{vpp_id}/stations/{station_id}")
async def remove_station_from_vpp(
    vpp_id: int,
    station_id: int,
    db: Session = Depends(get_db),
):
    """从虚拟电厂移除电站"""
    try:
        # 查找关联记录
        association = db.query(VirtualPowerPlantStation).filter(
            and_(
                VirtualPowerPlantStation.vpp_id == vpp_id,
                VirtualPowerPlantStation.station_id == station_id,
                VirtualPowerPlantStation.is_active == True
            )
        ).first()

        if not association:
            raise HTTPException(status_code=404, detail="电站不在该虚拟电厂中")

        # 获取电站信息
        station = db.query(PowerStation).filter(PowerStation.id == station_id).first()

        # 标记为非活跃
        association.is_active = False
        association.leave_date = datetime.now()

        # 更新虚拟电厂的总容量
        vpp = db.query(VirtualPowerPlant).filter(VirtualPowerPlant.id == vpp_id).first()
        if vpp and station:
            vpp.total_capacity = max(0, (vpp.total_capacity or 0) - station.installed_capacity)
            vpp.available_capacity = max(0, (vpp.available_capacity or 0) - station.installed_capacity)

        db.commit()

        return {"message": "电站移除成功"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"移除电站失败: {str(e)}")


# 前端兼容性API别名

@router.get("/list")
async def get_vpp_list(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """
    获取虚拟电厂列表 - /virtual-power-plants 的别名，为前端兼容性添加
    """
    return await get_virtual_power_plants(skip, limit, status, db)


@router.get("/stations")
async def get_stations_list(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    station_type: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """
    获取电站列表 - /power-stations 的别名，为前端兼容性添加
    """
    return await get_power_stations(skip, limit, station_type, status, db)
