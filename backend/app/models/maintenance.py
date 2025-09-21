"""
检修计划管理数据模型
"""

from sqlalchemy import Column, Integer, String, DateTime, Text, Float, Boolean, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
import enum

from app.core.database import Base


class MaintenanceType(enum.Enum):
    """检修类型"""
    PLANNED = "planned"  # 计划检修
    EMERGENCY = "emergency"  # 紧急检修
    PREVENTIVE = "preventive"  # 预防性检修
    CORRECTIVE = "corrective"  # 纠正性检修
    OVERHAUL = "overhaul"  # 大修
    INSPECTION = "inspection"  # 检查


class MaintenanceStatus(enum.Enum):
    """检修状态"""
    PLANNED = "planned"  # 已计划
    APPROVED = "approved"  # 已批准
    SCHEDULED = "scheduled"  # 已安排
    IN_PROGRESS = "in_progress"  # 进行中
    COMPLETED = "completed"  # 已完成
    CANCELLED = "cancelled"  # 已取消
    POSTPONED = "postponed"  # 已推迟


class MaintenancePriority(enum.Enum):
    """检修优先级"""
    LOW = "low"  # 低
    MEDIUM = "medium"  # 中
    HIGH = "high"  # 高
    CRITICAL = "critical"  # 紧急


class MaintenancePlan(Base):
    """检修计划表"""
    __tablename__ = "maintenance_plans"

    id = Column(Integer, primary_key=True, index=True)
    plan_code = Column(String(50), unique=True, index=True, comment="计划编号")
    station_id = Column(Integer, ForeignKey("power_stations.id"), nullable=False, comment="电站ID")
    
    # 基本信息
    title = Column(String(200), nullable=False, comment="检修标题")
    description = Column(Text, comment="检修描述")
    maintenance_type = Column(Enum(MaintenanceType), nullable=False, comment="检修类型")
    priority = Column(Enum(MaintenancePriority), default=MaintenancePriority.MEDIUM, comment="优先级")
    status = Column(Enum(MaintenanceStatus), default=MaintenanceStatus.PLANNED, comment="状态")
    
    # 时间安排
    planned_start_time = Column(DateTime, nullable=False, comment="计划开始时间")
    planned_end_time = Column(DateTime, nullable=False, comment="计划结束时间")
    actual_start_time = Column(DateTime, comment="实际开始时间")
    actual_end_time = Column(DateTime, comment="实际结束时间")
    
    # 影响分析
    affected_capacity = Column(Float, comment="影响容量(MW)")
    estimated_loss = Column(Float, comment="预计损失(万元)")
    
    # 资源需求
    required_personnel = Column(Integer, comment="所需人员数量")
    required_materials = Column(Text, comment="所需材料清单(JSON)")
    estimated_cost = Column(Float, comment="预计成本(万元)")
    
    # 审批信息
    created_by = Column(String(100), comment="创建人")
    approved_by = Column(String(100), comment="批准人")
    approved_at = Column(DateTime, comment="批准时间")
    
    # 备注
    notes = Column(Text, comment="备注")
    
    # 时间戳
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")
    
    # 关系
    station = relationship("PowerStation", back_populates="maintenance_plans")
    tasks = relationship("MaintenanceTask", back_populates="plan", cascade="all, delete-orphan")
    records = relationship("MaintenanceRecord", back_populates="plan", cascade="all, delete-orphan")


class MaintenanceTask(Base):
    """检修任务表"""
    __tablename__ = "maintenance_tasks"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(Integer, ForeignKey("maintenance_plans.id"), nullable=False, comment="检修计划ID")
    
    # 任务信息
    task_name = Column(String(200), nullable=False, comment="任务名称")
    task_description = Column(Text, comment="任务描述")
    sequence_order = Column(Integer, default=1, comment="执行顺序")
    
    # 时间安排
    planned_duration = Column(Integer, comment="计划时长(小时)")
    actual_duration = Column(Integer, comment="实际时长(小时)")
    
    # 状态
    status = Column(Enum(MaintenanceStatus), default=MaintenanceStatus.PLANNED, comment="任务状态")
    progress = Column(Float, default=0.0, comment="完成进度(0-100)")
    
    # 责任人
    assigned_to = Column(String(100), comment="负责人")
    team_members = Column(Text, comment="团队成员(JSON)")
    
    # 质量检查
    quality_check_required = Column(Boolean, default=False, comment="是否需要质量检查")
    quality_check_passed = Column(Boolean, comment="质量检查是否通过")
    quality_check_notes = Column(Text, comment="质量检查备注")
    
    # 时间戳
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")
    
    # 关系
    plan = relationship("MaintenancePlan", back_populates="tasks")


class MaintenanceRecord(Base):
    """检修记录表"""
    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(Integer, ForeignKey("maintenance_plans.id"), nullable=False, comment="检修计划ID")
    
    # 记录信息
    record_type = Column(String(50), comment="记录类型")
    title = Column(String(200), nullable=False, comment="记录标题")
    content = Column(Text, nullable=False, comment="记录内容")
    
    # 附件
    attachments = Column(Text, comment="附件列表(JSON)")
    
    # 记录人
    recorded_by = Column(String(100), comment="记录人")
    record_time = Column(DateTime, default=func.now(), comment="记录时间")
    
    # 时间戳
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    
    # 关系
    plan = relationship("MaintenancePlan", back_populates="records")


class MaintenanceImpact(Base):
    """检修影响分析表"""
    __tablename__ = "maintenance_impacts"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(Integer, ForeignKey("maintenance_plans.id"), nullable=False, comment="检修计划ID")
    
    # 影响类型
    impact_type = Column(String(50), comment="影响类型")  # capacity, revenue, reliability等
    
    # 影响程度
    impact_level = Column(String(20), comment="影响程度")  # low, medium, high, critical
    impact_value = Column(Float, comment="影响数值")
    impact_unit = Column(String(20), comment="影响单位")
    
    # 影响时间
    impact_start_time = Column(DateTime, comment="影响开始时间")
    impact_end_time = Column(DateTime, comment="影响结束时间")
    
    # 缓解措施
    mitigation_measures = Column(Text, comment="缓解措施")
    mitigation_effectiveness = Column(Float, comment="缓解效果(0-100%)")
    
    # 备注
    notes = Column(Text, comment="备注")
    
    # 时间戳
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")


class MaintenanceTemplate(Base):
    """检修模板表"""
    __tablename__ = "maintenance_templates"

    id = Column(Integer, primary_key=True, index=True)
    
    # 模板信息
    template_name = Column(String(200), nullable=False, comment="模板名称")
    template_description = Column(Text, comment="模板描述")
    maintenance_type = Column(Enum(MaintenanceType), nullable=False, comment="检修类型")
    
    # 适用范围
    applicable_station_types = Column(Text, comment="适用电站类型(JSON)")
    applicable_equipment = Column(Text, comment="适用设备(JSON)")
    
    # 模板内容
    task_templates = Column(Text, comment="任务模板(JSON)")
    checklist_templates = Column(Text, comment="检查清单模板(JSON)")
    
    # 时间估算
    estimated_duration = Column(Integer, comment="预计时长(小时)")
    estimated_cost = Column(Float, comment="预计成本(万元)")
    
    # 状态
    is_active = Column(Boolean, default=True, comment="是否启用")
    
    # 创建信息
    created_by = Column(String(100), comment="创建人")
    
    # 时间戳
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")
