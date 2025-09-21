"""
检修计划管理服务
"""

from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func
import json
import logging

from app.models.maintenance import (
    MaintenancePlan, MaintenanceTask, MaintenanceRecord, 
    MaintenanceImpact, MaintenanceTemplate,
    MaintenanceType, MaintenanceStatus, MaintenancePriority
)
from app.models.virtual_power_plant import PowerStation
from app.core.database import get_db

logger = logging.getLogger(__name__)


class MaintenanceService:
    """检修计划管理服务"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def create_maintenance_plan(self, plan_data: Dict[str, Any]) -> MaintenancePlan:
        """创建检修计划"""
        try:
            # 生成计划编号
            plan_code = self._generate_plan_code(plan_data.get("maintenance_type"))
            
            # 创建检修计划
            plan = MaintenancePlan(
                plan_code=plan_code,
                station_id=plan_data["station_id"],
                title=plan_data["title"],
                description=plan_data.get("description"),
                maintenance_type=MaintenanceType(plan_data["maintenance_type"]),
                priority=MaintenancePriority(plan_data.get("priority", "medium")),
                planned_start_time=datetime.fromisoformat(plan_data["planned_start_time"]),
                planned_end_time=datetime.fromisoformat(plan_data["planned_end_time"]),
                affected_capacity=plan_data.get("affected_capacity"),
                estimated_loss=plan_data.get("estimated_loss"),
                required_personnel=plan_data.get("required_personnel"),
                required_materials=json.dumps(plan_data.get("required_materials", [])),
                estimated_cost=plan_data.get("estimated_cost"),
                created_by=plan_data.get("created_by"),
                notes=plan_data.get("notes")
            )
            
            self.db.add(plan)
            self.db.commit()
            self.db.refresh(plan)
            
            # 创建默认任务（如果提供了任务模板）
            if "tasks" in plan_data:
                for task_data in plan_data["tasks"]:
                    self.create_maintenance_task(plan.id, task_data)
            
            # 分析影响
            self._analyze_maintenance_impact(plan)
            
            logger.info(f"创建检修计划成功: {plan.plan_code}")
            return plan
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"创建检修计划失败: {str(e)}")
            raise
    
    def create_maintenance_task(self, plan_id: int, task_data: Dict[str, Any]) -> MaintenanceTask:
        """创建检修任务"""
        try:
            task = MaintenanceTask(
                plan_id=plan_id,
                task_name=task_data["task_name"],
                task_description=task_data.get("task_description"),
                sequence_order=task_data.get("sequence_order", 1),
                planned_duration=task_data.get("planned_duration"),
                assigned_to=task_data.get("assigned_to"),
                team_members=json.dumps(task_data.get("team_members", [])),
                quality_check_required=task_data.get("quality_check_required", False)
            )
            
            self.db.add(task)
            self.db.commit()
            self.db.refresh(task)
            
            logger.info(f"创建检修任务成功: {task.task_name}")
            return task
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"创建检修任务失败: {str(e)}")
            raise
    
    def update_maintenance_plan_status(self, plan_id: int, status: str, user: str = None) -> MaintenancePlan:
        """更新检修计划状态"""
        try:
            plan = self.db.query(MaintenancePlan).filter(MaintenancePlan.id == plan_id).first()
            if not plan:
                raise ValueError(f"检修计划 {plan_id} 不存在")
            
            old_status = plan.status
            plan.status = MaintenanceStatus(status)
            
            # 根据状态更新相关字段
            if status == MaintenanceStatus.APPROVED.value:
                plan.approved_by = user
                plan.approved_at = datetime.now()
            elif status == MaintenanceStatus.IN_PROGRESS.value:
                plan.actual_start_time = datetime.now()
            elif status == MaintenanceStatus.COMPLETED.value:
                plan.actual_end_time = datetime.now()
            
            self.db.commit()
            
            # 记录状态变更
            self.add_maintenance_record(
                plan_id=plan_id,
                record_type="status_change",
                title="状态变更",
                content=f"状态从 {old_status.value} 变更为 {status}",
                recorded_by=user
            )
            
            logger.info(f"更新检修计划状态成功: {plan.plan_code} -> {status}")
            return plan
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"更新检修计划状态失败: {str(e)}")
            raise
    
    def update_task_progress(self, task_id: int, progress: float, user: str = None) -> MaintenanceTask:
        """更新任务进度"""
        try:
            task = self.db.query(MaintenanceTask).filter(MaintenanceTask.id == task_id).first()
            if not task:
                raise ValueError(f"检修任务 {task_id} 不存在")
            
            old_progress = task.progress
            task.progress = min(100.0, max(0.0, progress))
            
            # 根据进度更新状态
            if task.progress == 0:
                task.status = MaintenanceStatus.PLANNED
            elif task.progress == 100:
                task.status = MaintenanceStatus.COMPLETED
            else:
                task.status = MaintenanceStatus.IN_PROGRESS
            
            self.db.commit()
            
            # 记录进度更新
            self.add_maintenance_record(
                plan_id=task.plan_id,
                record_type="task_progress",
                title=f"任务进度更新: {task.task_name}",
                content=f"进度从 {old_progress}% 更新为 {progress}%",
                recorded_by=user
            )
            
            logger.info(f"更新任务进度成功: {task.task_name} -> {progress}%")
            return task
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"更新任务进度失败: {str(e)}")
            raise
    
    def add_maintenance_record(self, plan_id: int, record_type: str, title: str, 
                             content: str, recorded_by: str = None, attachments: List[str] = None) -> MaintenanceRecord:
        """添加检修记录"""
        try:
            record = MaintenanceRecord(
                plan_id=plan_id,
                record_type=record_type,
                title=title,
                content=content,
                recorded_by=recorded_by,
                attachments=json.dumps(attachments or [])
            )
            
            self.db.add(record)
            self.db.commit()
            self.db.refresh(record)
            
            logger.info(f"添加检修记录成功: {title}")
            return record
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"添加检修记录失败: {str(e)}")
            raise
    
    def get_maintenance_plans(self, station_id: Optional[int] = None, 
                            status: Optional[str] = None,
                            start_date: Optional[datetime] = None,
                            end_date: Optional[datetime] = None,
                            limit: int = 100, offset: int = 0) -> List[MaintenancePlan]:
        """获取检修计划列表"""
        try:
            query = self.db.query(MaintenancePlan)
            
            # 过滤条件
            if station_id:
                query = query.filter(MaintenancePlan.station_id == station_id)
            
            if status:
                query = query.filter(MaintenancePlan.status == MaintenanceStatus(status))
            
            if start_date:
                query = query.filter(MaintenancePlan.planned_start_time >= start_date)
            
            if end_date:
                query = query.filter(MaintenancePlan.planned_end_time <= end_date)
            
            # 排序和分页
            plans = query.order_by(MaintenancePlan.planned_start_time.desc()).offset(offset).limit(limit).all()
            
            return plans
            
        except Exception as e:
            logger.error(f"获取检修计划列表失败: {str(e)}")
            raise
    
    def get_maintenance_plan_detail(self, plan_id: int) -> Dict[str, Any]:
        """获取检修计划详情"""
        try:
            plan = self.db.query(MaintenancePlan).filter(MaintenancePlan.id == plan_id).first()
            if not plan:
                raise ValueError(f"检修计划 {plan_id} 不存在")
            
            # 获取关联数据
            tasks = self.db.query(MaintenanceTask).filter(MaintenanceTask.plan_id == plan_id).order_by(MaintenanceTask.sequence_order).all()
            records = self.db.query(MaintenanceRecord).filter(MaintenanceRecord.plan_id == plan_id).order_by(MaintenanceRecord.record_time.desc()).all()
            impacts = self.db.query(MaintenanceImpact).filter(MaintenanceImpact.plan_id == plan_id).all()
            
            # 计算统计信息
            total_tasks = len(tasks)
            completed_tasks = len([t for t in tasks if t.status == MaintenanceStatus.COMPLETED])
            avg_progress = sum(t.progress for t in tasks) / total_tasks if total_tasks > 0 else 0
            
            return {
                "plan": plan,
                "tasks": tasks,
                "records": records,
                "impacts": impacts,
                "statistics": {
                    "total_tasks": total_tasks,
                    "completed_tasks": completed_tasks,
                    "avg_progress": round(avg_progress, 2),
                    "completion_rate": round(completed_tasks / total_tasks * 100, 2) if total_tasks > 0 else 0
                }
            }
            
        except Exception as e:
            logger.error(f"获取检修计划详情失败: {str(e)}")
            raise
    
    def get_maintenance_calendar(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """获取检修日历"""
        try:
            plans = self.db.query(MaintenancePlan).filter(
                and_(
                    MaintenancePlan.planned_start_time <= end_date,
                    MaintenancePlan.planned_end_time >= start_date
                )
            ).all()
            
            calendar_events = []
            for plan in plans:
                calendar_events.append({
                    "id": plan.id,
                    "title": plan.title,
                    "start": plan.planned_start_time.isoformat(),
                    "end": plan.planned_end_time.isoformat(),
                    "type": plan.maintenance_type.value,
                    "status": plan.status.value,
                    "priority": plan.priority.value,
                    "station_name": plan.station.name if plan.station else "未知电站",
                    "affected_capacity": plan.affected_capacity
                })
            
            return calendar_events
            
        except Exception as e:
            logger.error(f"获取检修日历失败: {str(e)}")
            raise
    
    def _generate_plan_code(self, maintenance_type: str) -> str:
        """生成检修计划编号"""
        try:
            # 格式: JX-YYYYMMDD-TYPE-序号
            today = datetime.now()
            date_str = today.strftime("%Y%m%d")
            type_code = {
                "planned": "JH",
                "emergency": "JJ",
                "preventive": "YF",
                "corrective": "JZ",
                "overhaul": "DX",
                "inspection": "JC"
            }.get(maintenance_type, "JX")
            
            # 查询当天同类型计划数量
            count = self.db.query(MaintenancePlan).filter(
                and_(
                    MaintenancePlan.plan_code.like(f"JX-{date_str}-{type_code}-%"),
                    func.date(MaintenancePlan.created_at) == today.date()
                )
            ).count()
            
            sequence = str(count + 1).zfill(3)
            return f"JX-{date_str}-{type_code}-{sequence}"
            
        except Exception as e:
            logger.error(f"生成计划编号失败: {str(e)}")
            return f"JX-{datetime.now().strftime('%Y%m%d')}-XX-001"
    
    def _analyze_maintenance_impact(self, plan: MaintenancePlan):
        """分析检修影响"""
        try:
            # 容量影响分析
            if plan.affected_capacity and plan.affected_capacity > 0:
                capacity_impact = MaintenanceImpact(
                    plan_id=plan.id,
                    impact_type="capacity",
                    impact_level="high" if plan.affected_capacity > 100 else "medium",
                    impact_value=plan.affected_capacity,
                    impact_unit="MW",
                    impact_start_time=plan.planned_start_time,
                    impact_end_time=plan.planned_end_time,
                    notes=f"检修期间将影响 {plan.affected_capacity} MW 发电容量"
                )
                self.db.add(capacity_impact)
            
            # 经济影响分析
            if plan.estimated_loss and plan.estimated_loss > 0:
                economic_impact = MaintenanceImpact(
                    plan_id=plan.id,
                    impact_type="revenue",
                    impact_level="high" if plan.estimated_loss > 50 else "medium",
                    impact_value=plan.estimated_loss,
                    impact_unit="万元",
                    impact_start_time=plan.planned_start_time,
                    impact_end_time=plan.planned_end_time,
                    notes=f"检修期间预计损失收益 {plan.estimated_loss} 万元"
                )
                self.db.add(economic_impact)
            
            self.db.commit()
            
        except Exception as e:
            logger.error(f"分析检修影响失败: {str(e)}")
            # 不抛出异常，影响分析失败不应该阻止计划创建
