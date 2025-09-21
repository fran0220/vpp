"""
虚拟电厂数据模型 - 符合RPD.md和《浙江省虚拟电厂运营管理细则》要求
"""

from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, Text, Enum, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class VirtualPowerPlantStatus(enum.Enum):
    """虚拟电厂状态枚举"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    MAINTENANCE = "maintenance"
    SUSPENDED = "suspended"


class PowerStationType(enum.Enum):
    """电站类型枚举"""
    THERMAL = "thermal"          # 火电
    HYDRO = "hydro"             # 水电
    WIND = "wind"               # 风电
    SOLAR = "solar"             # 光伏
    NUCLEAR = "nuclear"         # 核电
    BIOMASS = "biomass"         # 生物质
    STORAGE = "storage"         # 储能
    LOAD = "load"               # 负荷


class PowerStationStatus(enum.Enum):
    """电站状态枚举"""
    ONLINE = "online"
    OFFLINE = "offline"
    MAINTENANCE = "maintenance"
    STANDBY = "standby"
    FAULT = "fault"


# RPD.md 新增枚举类型
class ThirdPartyType(enum.Enum):
    """第三方主体类型 - RPD要求"""
    STORAGE_OPERATOR = "storage_operator"           # 储能运营商
    LOAD_AGGREGATOR = "load_aggregator"            # 负荷聚合商
    DISTRIBUTED_ENERGY = "distributed_energy"      # 分布式能源
    DEMAND_RESPONSE = "demand_response"            # 需求响应
    ENERGY_SERVICE = "energy_service"              # 综合能源服务商


class ResourceCapability(enum.Enum):
    """资源"四可"能力 - RPD核心要求"""
    OBSERVABLE = "observable"    # 可观
    MEASURABLE = "measurable"    # 可测
    ADJUSTABLE = "adjustable"    # 可调
    CONTROLLABLE = "controllable" # 可控


class DynamicRating(enum.Enum):
    """动态评级等级 - RPD要求"""
    A_PLUS = "A+"    # A+级
    A = "A"          # A级
    B_PLUS = "B+"    # B+级
    B = "B"          # B级 (准入门槛)
    C = "C"          # C级
    D = "D"          # D级 (需整改)


class AuxiliaryServiceType(enum.Enum):
    """辅助服务类型 - RPD要求"""
    SPINNING_RESERVE = "spinning_reserve"      # 旋转备用
    VALLEY_FILLING = "valley_filling"          # 填谷调峰
    FREQUENCY_REGULATION = "frequency_regulation" # 调频服务
    BLACK_START = "black_start"                # 黑启动
    REACTIVE_SUPPORT = "reactive_support"      # 无功支撑


class CertificationStatus(enum.Enum):
    """认证状态"""
    PENDING = "pending"        # 待认证
    IN_PROGRESS = "in_progress" # 认证中
    APPROVED = "approved"      # 已通过
    REJECTED = "rejected"      # 已拒绝
    EXPIRED = "expired"        # 已过期


class VirtualPowerPlant(Base):
    """虚拟电厂表"""
    __tablename__ = "virtual_power_plants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)  # 虚拟电厂编码
    description = Column(Text)
    
    # 基本信息
    region = Column(String(50))  # 所属区域
    operator = Column(String(100))  # 运营商
    contact_person = Column(String(50))  # 联系人
    contact_phone = Column(String(20))  # 联系电话
    
    # 容量信息
    total_capacity = Column(Float, default=0.0)  # 总装机容量 (MW)
    available_capacity = Column(Float, default=0.0)  # 可用容量 (MW)
    current_output = Column(Float, default=0.0)  # 当前出力 (MW)
    
    # 状态信息
    status = Column(Enum(VirtualPowerPlantStatus), default=VirtualPowerPlantStatus.ACTIVE)
    is_certified = Column(Boolean, default=False)  # 是否通过认证
    certification_level = Column(String(10))  # 认证等级 (A, B, C)
    
    # 评级信息
    capability_score = Column(Float, default=0.0)  # 能力建设评分 (0-100)
    response_score = Column(Float, default=0.0)  # 响应执行评分 (0-100)
    overall_rating = Column(Float, default=0.0)  # 综合评级 (0-100)
    last_rating_date = Column(DateTime(timezone=True))  # 最后评级时间
    
    # 创建者和管理员
    created_by = Column(Integer, ForeignKey("users.id"))
    manager_id = Column(Integer, ForeignKey("users.id"))
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 关系
    stations = relationship("VirtualPowerPlantStation", back_populates="virtual_power_plant")
    aggregation_data = relationship("VirtualPowerPlantAggregation", back_populates="virtual_power_plant")

    def __repr__(self):
        return f"<VirtualPowerPlant(id={self.id}, name='{self.name}', code='{self.code}')>"


class PowerStation(Base):
    """电站表"""
    __tablename__ = "power_stations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)  # 电站编码
    station_type = Column(Enum(PowerStationType), nullable=False)
    
    # 基本信息
    location = Column(String(200))  # 地理位置
    latitude = Column(Float)  # 纬度
    longitude = Column(Float)  # 经度
    owner = Column(String(100))  # 所有者
    operator = Column(String(100))  # 运营商
    
    # 技术参数
    installed_capacity = Column(Float, nullable=False)  # 装机容量 (MW)
    rated_power = Column(Float)  # 额定功率 (MW)
    min_output = Column(Float, default=0.0)  # 最小出力 (MW)
    max_output = Column(Float)  # 最大出力 (MW)
    efficiency = Column(Float)  # 效率 (%)
    
    # 状态信息
    status = Column(Enum(PowerStationStatus), default=PowerStationStatus.OFFLINE)
    current_output = Column(Float, default=0.0)  # 当前出力 (MW)
    availability = Column(Float, default=100.0)  # 可用率 (%)
    
    # 调节能力
    is_controllable = Column(Boolean, default=False)  # 是否可控
    is_observable = Column(Boolean, default=False)  # 是否可观
    is_measurable = Column(Boolean, default=False)  # 是否可测
    is_adjustable = Column(Boolean, default=False)  # 是否可调
    
    # 成本信息
    variable_cost = Column(Float, default=0.0)  # 可变成本 (元/MWh)
    fixed_cost = Column(Float, default=0.0)  # 固定成本 (元/天)
    startup_cost = Column(Float, default=0.0)  # 启动成本 (元)
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 关系
    vpp_associations = relationship("VirtualPowerPlantStation", back_populates="power_station")
    station_data = relationship("StationData", back_populates="power_station")
    maintenance_plans = relationship("MaintenancePlan", back_populates="station")

    def __repr__(self):
        return f"<PowerStation(id={self.id}, name='{self.name}', type='{self.station_type.value}')>"


class VirtualPowerPlantStation(Base):
    """虚拟电厂-电站关联表"""
    __tablename__ = "vpp_stations"

    id = Column(Integer, primary_key=True, index=True)
    vpp_id = Column(Integer, ForeignKey("virtual_power_plants.id"), nullable=False)
    station_id = Column(Integer, ForeignKey("power_stations.id"), nullable=False)
    
    # 关联信息
    join_date = Column(DateTime(timezone=True), nullable=False, default=func.now())
    leave_date = Column(DateTime(timezone=True))  # 退出日期
    is_active = Column(Boolean, default=True)
    
    # 权重和优先级
    weight = Column(Float, default=1.0)  # 权重
    priority = Column(Integer, default=1)  # 优先级
    
    # 分成比例
    revenue_share = Column(Float, default=0.0)  # 收益分成比例 (%)
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 关系
    virtual_power_plant = relationship("VirtualPowerPlant", back_populates="stations")
    power_station = relationship("PowerStation", back_populates="vpp_associations")

    def __repr__(self):
        return f"<VirtualPowerPlantStation(vpp_id={self.vpp_id}, station_id={self.station_id})>"


class StationData(Base):
    """电站数据表"""
    __tablename__ = "station_data"

    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(Integer, ForeignKey("power_stations.id"), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    
    # 实时数据
    active_power = Column(Float, default=0.0)  # 有功功率 (MW)
    reactive_power = Column(Float, default=0.0)  # 无功功率 (MVar)
    voltage = Column(Float)  # 电压 (kV)
    current = Column(Float)  # 电流 (A)
    frequency = Column(Float, default=50.0)  # 频率 (Hz)
    
    # 环境数据
    temperature = Column(Float)  # 温度 (°C)
    humidity = Column(Float)  # 湿度 (%)
    wind_speed = Column(Float)  # 风速 (m/s)
    solar_irradiance = Column(Float)  # 太阳辐射 (W/m²)
    
    # 状态数据
    efficiency = Column(Float)  # 效率 (%)
    availability = Column(Float)  # 可用率 (%)
    capacity_factor = Column(Float)  # 容量因子 (%)
    
    # 经济数据
    generation_cost = Column(Float)  # 发电成本 (元/MWh)
    revenue = Column(Float)  # 收益 (元)
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关系
    power_station = relationship("PowerStation", back_populates="station_data")

    def __repr__(self):
        return f"<StationData(station_id={self.station_id}, timestamp='{self.timestamp}')>"


class VirtualPowerPlantAggregation(Base):
    """虚拟电厂聚合数据表"""
    __tablename__ = "vpp_aggregations"

    id = Column(Integer, primary_key=True, index=True)
    vpp_id = Column(Integer, ForeignKey("virtual_power_plants.id"), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    
    # 聚合数据
    total_active_power = Column(Float, default=0.0)  # 总有功功率 (MW)
    total_reactive_power = Column(Float, default=0.0)  # 总无功功率 (MVar)
    total_capacity = Column(Float, default=0.0)  # 总容量 (MW)
    available_capacity = Column(Float, default=0.0)  # 可用容量 (MW)
    
    # 统计数据
    online_stations = Column(Integer, default=0)  # 在线电站数
    total_stations = Column(Integer, default=0)  # 总电站数
    avg_efficiency = Column(Float, default=0.0)  # 平均效率 (%)
    avg_availability = Column(Float, default=0.0)  # 平均可用率 (%)
    
    # 经济数据
    total_revenue = Column(Float, default=0.0)  # 总收益 (元)
    total_cost = Column(Float, default=0.0)  # 总成本 (元)
    net_profit = Column(Float, default=0.0)  # 净利润 (元)
    
    # 调节能力
    upward_regulation = Column(Float, default=0.0)  # 上调能力 (MW)
    downward_regulation = Column(Float, default=0.0)  # 下调能力 (MW)
    response_time = Column(Float, default=0.0)  # 响应时间 (秒)
    
    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关系
    virtual_power_plant = relationship("VirtualPowerPlant", back_populates="aggregation_data")

    def __repr__(self):
        return f"<VirtualPowerPlantAggregation(vpp_id={self.vpp_id}, timestamp='{self.timestamp}')>"


# RPD.md 新增数据表
class ThirdPartyEntity(Base):
    """第三方主体表 - RPD要求"""
    __tablename__ = "third_party_entities"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)  # 主体编码
    entity_type = Column(Enum(ThirdPartyType), nullable=False)

    # 基本信息
    legal_name = Column(String(200), nullable=False)  # 法定名称
    unified_credit_code = Column(String(50), unique=True)  # 统一社会信用代码
    business_license = Column(String(100))  # 营业执照号
    legal_representative = Column(String(50))  # 法定代表人

    # 联系信息
    contact_person = Column(String(50))  # 联系人
    contact_phone = Column(String(20))  # 联系电话
    contact_email = Column(String(100))  # 联系邮箱
    address = Column(String(500))  # 地址

    # 注册信息
    registration_date = Column(DateTime(timezone=True))  # 注册日期
    registration_status = Column(Enum(CertificationStatus), default=CertificationStatus.PENDING)
    approval_date = Column(DateTime(timezone=True))  # 批准日期
    expiry_date = Column(DateTime(timezone=True))  # 有效期

    # 资质信息
    qualification_documents = Column(JSON)  # 资质文件 JSON
    business_scope = Column(Text)  # 经营范围
    registered_capital = Column(Float)  # 注册资本 (万元)

    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # 关系
    resource_certifications = relationship("ResourceCertification", back_populates="third_party_entity")
    auxiliary_services = relationship("AuxiliaryServiceApplication", back_populates="third_party_entity")

    def __repr__(self):
        return f"<ThirdPartyEntity(id={self.id}, name='{self.name}', type='{self.entity_type.value}')>"


class ResourceCertification(Base):
    """资源"四可"认证表 - RPD核心要求"""
    __tablename__ = "resource_certifications"

    id = Column(Integer, primary_key=True, index=True)
    third_party_id = Column(Integer, ForeignKey("third_party_entities.id"), nullable=False)
    station_id = Column(Integer, ForeignKey("power_stations.id"), nullable=False)

    # 认证信息
    capability_type = Column(Enum(ResourceCapability), nullable=False)
    certification_status = Column(Enum(CertificationStatus), default=CertificationStatus.PENDING)

    # 认证详情
    certification_date = Column(DateTime(timezone=True))  # 认证日期
    expiry_date = Column(DateTime(timezone=True))  # 有效期
    certification_authority = Column(String(100))  # 认证机构
    certificate_number = Column(String(100))  # 证书编号

    # 技术参数
    technical_parameters = Column(JSON)  # 技术参数 JSON
    test_results = Column(JSON)  # 测试结果 JSON
    monitoring_data = Column(JSON)  # 监测数据 JSON

    # 认证文件
    certification_documents = Column(JSON)  # 认证文件 JSON
    test_reports = Column(JSON)  # 测试报告 JSON

    # 备注
    remarks = Column(Text)  # 备注
    rejection_reason = Column(Text)  # 拒绝原因

    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # 关系
    third_party_entity = relationship("ThirdPartyEntity", back_populates="resource_certifications")
    power_station = relationship("PowerStation")

    def __repr__(self):
        return f"<ResourceCertification(id={self.id}, capability='{self.capability_type.value}')>"


class DynamicRatingRecord(Base):
    """动态评级记录表 - RPD要求"""
    __tablename__ = "dynamic_rating_records"

    id = Column(Integer, primary_key=True, index=True)
    vpp_id = Column(Integer, ForeignKey("virtual_power_plants.id"), nullable=False)
    third_party_id = Column(Integer, ForeignKey("third_party_entities.id"))

    # 评级信息
    rating_period = Column(String(20), nullable=False)  # 评级周期 (YYYY-MM)
    rating_level = Column(Enum(DynamicRating), nullable=False)
    previous_rating = Column(Enum(DynamicRating))  # 上期评级

    # 评分详情 (RPD要求：能力建设30% + 响应执行70%)
    capability_score = Column(Float, nullable=False)  # 能力建设评分 (0-100)
    response_score = Column(Float, nullable=False)  # 响应执行评分 (0-100)
    overall_score = Column(Float, nullable=False)  # 综合评分 (0-100)

    # 能力建设细分 (30%)
    infrastructure_score = Column(Float, default=0.0)  # 基础设施 (10%)
    technology_score = Column(Float, default=0.0)  # 技术能力 (10%)
    management_score = Column(Float, default=0.0)  # 管理能力 (10%)

    # 响应执行细分 (70%)
    response_accuracy = Column(Float, default=0.0)  # 响应准确性 (25%)
    response_speed = Column(Float, default=0.0)  # 响应速度 (20%)
    execution_reliability = Column(Float, default=0.0)  # 执行可靠性 (25%)

    # 评级结果
    is_qualified = Column(Boolean, default=False)  # 是否合格 (B级以上)
    needs_improvement = Column(Boolean, default=False)  # 是否需要整改
    improvement_deadline = Column(DateTime(timezone=True))  # 整改期限

    # 评级详情
    rating_details = Column(JSON)  # 评级详情 JSON
    improvement_plan = Column(Text)  # 整改计划
    evaluator = Column(String(100))  # 评级人员

    # 时间戳
    rating_date = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # 关系
    virtual_power_plant = relationship("VirtualPowerPlant")
    third_party_entity = relationship("ThirdPartyEntity")

    def __repr__(self):
        return f"<DynamicRatingRecord(id={self.id}, period='{self.rating_period}', rating='{self.rating_level.value}')>"


class AuxiliaryServiceApplication(Base):
    """辅助服务申报表 - RPD要求"""
    __tablename__ = "auxiliary_service_applications"

    id = Column(Integer, primary_key=True, index=True)
    third_party_id = Column(Integer, ForeignKey("third_party_entities.id"), nullable=False)
    vpp_id = Column(Integer, ForeignKey("virtual_power_plants.id"))

    # 申报信息
    service_type = Column(Enum(AuxiliaryServiceType), nullable=False)
    application_date = Column(DateTime(timezone=True), nullable=False)
    service_period_start = Column(DateTime(timezone=True), nullable=False)
    service_period_end = Column(DateTime(timezone=True), nullable=False)

    # 服务能力
    declared_capacity = Column(Float, nullable=False)  # 申报容量 (MW)
    response_time = Column(Float)  # 响应时间 (秒)
    duration = Column(Float)  # 持续时间 (小时)
    availability = Column(Float)  # 可用率 (%)

    # 技术参数
    technical_specs = Column(JSON)  # 技术规格 JSON
    performance_parameters = Column(JSON)  # 性能参数 JSON

    # 申报状态
    application_status = Column(Enum(CertificationStatus), default=CertificationStatus.PENDING)
    approval_date = Column(DateTime(timezone=True))  # 批准日期
    rejection_reason = Column(Text)  # 拒绝原因

    # 中标信息
    is_successful = Column(Boolean, default=False)  # 是否中标
    awarded_capacity = Column(Float, default=0.0)  # 中标容量 (MW)
    service_price = Column(Float, default=0.0)  # 服务价格 (元/MW)

    # 执行情况
    actual_response_time = Column(Float)  # 实际响应时间 (秒)
    actual_capacity = Column(Float)  # 实际提供容量 (MW)
    execution_rate = Column(Float)  # 执行率 (%)

    # 结算信息
    settlement_amount = Column(Float, default=0.0)  # 结算金额 (元)
    penalty_amount = Column(Float, default=0.0)  # 罚款金额 (元)

    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # 关系
    third_party_entity = relationship("ThirdPartyEntity", back_populates="auxiliary_services")
    virtual_power_plant = relationship("VirtualPowerPlant")

    def __repr__(self):
        return f"<AuxiliaryServiceApplication(id={self.id}, service='{self.service_type.value}')>"
