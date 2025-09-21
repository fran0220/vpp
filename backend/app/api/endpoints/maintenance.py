"""
检修计划管理API端点
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Dict, Any, Optional
from datetime import datetime
from pydantic import BaseModel
from sqlalchemy.orm import Session
import logging

from app.core.database import get_db
from app.services.maintenance_service import MaintenanceService
from app.models.maintenance import MaintenanceType, MaintenanceStatus, MaintenancePriority

router = APIRouter()
logger = logging.getLogger(__name__)


# Pydantic模型
class MaintenancePlanCreate(BaseModel):
    station_id: int
    title: str
    description: Optional[str] = None
    maintenance_type: str
    priority: str = "medium"
    planned_start_time: str
    planned_end_time: str
    affected_capacity: Optional[float] = None
    estimated_loss: Optional[float] = None
    required_personnel: Optional[int] = None
    required_materials: Optional[List[str]] = []
    estimated_cost: Optional[float] = None
    created_by: Optional[str] = None
    notes: Optional[str] = None
    tasks: Optional[List[Dict[str, Any]]] = []


class MaintenanceTaskCreate(BaseModel):
    task_name: str
    task_description: Optional[str] = None
    sequence_order: int = 1
    planned_duration: Optional[int] = None
    assigned_to: Optional[str] = None
    team_members: Optional[List[str]] = []
    quality_check_required: bool = False


class MaintenanceRecordCreate(BaseModel):
    record_type: str
    title: str
    content: str
    recorded_by: Optional[str] = None
    attachments: Optional[List[str]] = []


@router.post("/plans")
async def create_maintenance_plan(
    plan_data: MaintenancePlanCreate,
    db: Session = Depends(get_db)
):
    """创建检修计划"""
    try:
        service = MaintenanceService(db)
        plan = service.create_maintenance_plan(plan_data.dict())
        
        return {
            "success": True,
            "message": "检修计划创建成功",
            "data": {
                "id": plan.id,
                "plan_code": plan.plan_code,
                "title": plan.title,
                "status": plan.status.value
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"创建检修计划失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"创建检修计划失败: {str(e)}")


@router.get("/plans")
async def get_maintenance_plans(
    station_id: Optional[int] = Query(None, description="电站ID"),
    status: Optional[str] = Query(None, description="状态"),
    start_date: Optional[str] = Query(None, description="开始日期"),
    end_date: Optional[str] = Query(None, description="结束日期"),
    limit: int = Query(100, description="限制数量"),
    offset: int = Query(0, description="偏移量"),
    db: Session = Depends(get_db)
):
    """获取检修计划列表"""
    try:
        service = MaintenanceService(db)
        
        # 转换日期参数
        start_dt = datetime.fromisoformat(start_date) if start_date else None
        end_dt = datetime.fromisoformat(end_date) if end_date else None
        
        plans = service.get_maintenance_plans(
            station_id=station_id,
            status=status,
            start_date=start_dt,
            end_date=end_dt,
            limit=limit,
            offset=offset
        )
        
        plan_list = []
        for plan in plans:
            plan_list.append({
                "id": plan.id,
                "plan_code": plan.plan_code,
                "title": plan.title,
                "maintenance_type": plan.maintenance_type.value,
                "priority": plan.priority.value,
                "status": plan.status.value,
                "planned_start_time": plan.planned_start_time.isoformat(),
                "planned_end_time": plan.planned_end_time.isoformat(),
                "affected_capacity": plan.affected_capacity,
                "estimated_cost": plan.estimated_cost,
                "created_by": plan.created_by,
                "created_at": plan.created_at.isoformat()
            })
        
        return {
            "success": True,
            "data": plan_list,
            "total_count": len(plan_list),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取检修计划列表失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取检修计划列表失败: {str(e)}")


@router.get("/plans/{plan_id}")
async def get_maintenance_plan_detail(
    plan_id: int,
    db: Session = Depends(get_db)
):
    """获取检修计划详情"""
    try:
        service = MaintenanceService(db)
        detail = service.get_maintenance_plan_detail(plan_id)
        
        plan = detail["plan"]
        tasks = detail["tasks"]
        records = detail["records"]
        impacts = detail["impacts"]
        statistics = detail["statistics"]
        
        # 格式化返回数据
        plan_data = {
            "id": plan.id,
            "plan_code": plan.plan_code,
            "title": plan.title,
            "description": plan.description,
            "maintenance_type": plan.maintenance_type.value,
            "priority": plan.priority.value,
            "status": plan.status.value,
            "planned_start_time": plan.planned_start_time.isoformat(),
            "planned_end_time": plan.planned_end_time.isoformat(),
            "actual_start_time": plan.actual_start_time.isoformat() if plan.actual_start_time else None,
            "actual_end_time": plan.actual_end_time.isoformat() if plan.actual_end_time else None,
            "affected_capacity": plan.affected_capacity,
            "estimated_loss": plan.estimated_loss,
            "required_personnel": plan.required_personnel,
            "estimated_cost": plan.estimated_cost,
            "created_by": plan.created_by,
            "approved_by": plan.approved_by,
            "notes": plan.notes
        }
        
        task_list = []
        for task in tasks:
            task_list.append({
                "id": task.id,
                "task_name": task.task_name,
                "task_description": task.task_description,
                "sequence_order": task.sequence_order,
                "status": task.status.value,
                "progress": task.progress,
                "planned_duration": task.planned_duration,
                "assigned_to": task.assigned_to,
                "quality_check_required": task.quality_check_required,
                "quality_check_passed": task.quality_check_passed
            })
        
        record_list = []
        for record in records:
            record_list.append({
                "id": record.id,
                "record_type": record.record_type,
                "title": record.title,
                "content": record.content,
                "recorded_by": record.recorded_by,
                "record_time": record.record_time.isoformat()
            })
        
        impact_list = []
        for impact in impacts:
            impact_list.append({
                "id": impact.id,
                "impact_type": impact.impact_type,
                "impact_level": impact.impact_level,
                "impact_value": impact.impact_value,
                "impact_unit": impact.impact_unit,
                "notes": impact.notes
            })
        
        return {
            "success": True,
            "data": {
                "plan": plan_data,
                "tasks": task_list,
                "records": record_list,
                "impacts": impact_list,
                "statistics": statistics
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取检修计划详情失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取检修计划详情失败: {str(e)}")


@router.put("/plans/{plan_id}/status")
async def update_maintenance_plan_status(
    plan_id: int,
    status: str,
    user: Optional[str] = Query(None, description="操作用户"),
    db: Session = Depends(get_db)
):
    """更新检修计划状态"""
    try:
        service = MaintenanceService(db)
        plan = service.update_maintenance_plan_status(plan_id, status, user)
        
        return {
            "success": True,
            "message": f"检修计划状态更新为: {status}",
            "data": {
                "id": plan.id,
                "plan_code": plan.plan_code,
                "status": plan.status.value,
                "updated_at": plan.updated_at.isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"更新检修计划状态失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"更新检修计划状态失败: {str(e)}")


@router.post("/plans/{plan_id}/tasks")
async def create_maintenance_task(
    plan_id: int,
    task_data: MaintenanceTaskCreate,
    db: Session = Depends(get_db)
):
    """创建检修任务"""
    try:
        service = MaintenanceService(db)
        task = service.create_maintenance_task(plan_id, task_data.dict())
        
        return {
            "success": True,
            "message": "检修任务创建成功",
            "data": {
                "id": task.id,
                "task_name": task.task_name,
                "status": task.status.value,
                "progress": task.progress
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"创建检修任务失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"创建检修任务失败: {str(e)}")


@router.put("/tasks/{task_id}/progress")
async def update_task_progress(
    task_id: int,
    progress: float,
    user: Optional[str] = Query(None, description="操作用户"),
    db: Session = Depends(get_db)
):
    """更新任务进度"""
    try:
        service = MaintenanceService(db)
        task = service.update_task_progress(task_id, progress, user)
        
        return {
            "success": True,
            "message": f"任务进度更新为: {progress}%",
            "data": {
                "id": task.id,
                "task_name": task.task_name,
                "progress": task.progress,
                "status": task.status.value
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"更新任务进度失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"更新任务进度失败: {str(e)}")


@router.post("/plans/{plan_id}/records")
async def add_maintenance_record(
    plan_id: int,
    record_data: MaintenanceRecordCreate,
    db: Session = Depends(get_db)
):
    """添加检修记录"""
    try:
        service = MaintenanceService(db)
        record = service.add_maintenance_record(
            plan_id=plan_id,
            record_type=record_data.record_type,
            title=record_data.title,
            content=record_data.content,
            recorded_by=record_data.recorded_by,
            attachments=record_data.attachments
        )
        
        return {
            "success": True,
            "message": "检修记录添加成功",
            "data": {
                "id": record.id,
                "title": record.title,
                "record_time": record.record_time.isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"添加检修记录失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"添加检修记录失败: {str(e)}")


@router.get("/calendar")
async def get_maintenance_calendar(
    start_date: str = Query(..., description="开始日期"),
    end_date: str = Query(..., description="结束日期"),
    db: Session = Depends(get_db)
):
    """获取检修日历"""
    try:
        service = MaintenanceService(db)
        
        start_dt = datetime.fromisoformat(start_date)
        end_dt = datetime.fromisoformat(end_date)
        
        events = service.get_maintenance_calendar(start_dt, end_dt)
        
        return {
            "success": True,
            "data": events,
            "total_count": len(events),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取检修日历失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取检修日历失败: {str(e)}")


@router.get("/statistics")
async def get_maintenance_statistics(
    station_id: Optional[int] = Query(None, description="电站ID"),
    year: Optional[int] = Query(None, description="年份"),
    db: Session = Depends(get_db)
):
    """获取检修统计信息"""
    try:
        # 模拟统计数据
        statistics = {
            "overview": {
                "total_plans": 45,
                "completed_plans": 38,
                "in_progress_plans": 5,
                "planned_plans": 2,
                "completion_rate": 84.4
            },
            "by_type": {
                "planned": 25,
                "emergency": 8,
                "preventive": 7,
                "corrective": 3,
                "overhaul": 2
            },
            "by_month": [
                {"month": "1月", "planned": 4, "completed": 4},
                {"month": "2月", "planned": 3, "completed": 3},
                {"month": "3月", "planned": 5, "completed": 4},
                {"month": "4月", "planned": 4, "completed": 4},
                {"month": "5月", "planned": 6, "completed": 5},
                {"month": "6月", "planned": 3, "completed": 3},
                {"month": "7月", "planned": 4, "completed": 3},
                {"month": "8月", "planned": 5, "completed": 4},
                {"month": "9月", "planned": 4, "completed": 3},
                {"month": "10月", "planned": 3, "completed": 2},
                {"month": "11月", "planned": 2, "completed": 2},
                {"month": "12月", "planned": 2, "completed": 1}
            ],
            "cost_analysis": {
                "total_cost": 1250.5,
                "avg_cost_per_plan": 27.8,
                "cost_by_type": {
                    "planned": 680.2,
                    "emergency": 320.8,
                    "preventive": 150.3,
                    "corrective": 65.4,
                    "overhaul": 33.8
                }
            },
            "impact_analysis": {
                "total_affected_capacity": 2850.0,
                "total_estimated_loss": 485.6,
                "avg_duration_hours": 18.5
            }
        }
        
        return {
            "success": True,
            "data": statistics,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"获取检修统计信息失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"获取检修统计信息失败: {str(e)}")
